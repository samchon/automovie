import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { cutCurveNumbers } from "./cutCurveNumbers";
import { followMassLeads } from "./followMassLeads";
import { listSwingKnots } from "./listSwingKnots";
import { measureMassSupport } from "./measureMassSupport";
import { prepareBearingReader } from "./prepareBearingReader";
import { prepareLevelFrame } from "./prepareLevelFrame";
import { shiftLoads } from "./shiftLoads";
import { stepBeside } from "./stepBeside";
import { stepMassDrive } from "./stepMassDrive";

const { closestPointsBetweenSegments } = AutoMovieGeometryMath;
const zero = { x: 0, y: 0, z: 0 };
const up = { ...zero, y: 1 };
const gravity = { ...zero, y: -10 };

test("a large clock keeps distinct neighbouring samples and cuts at the actual start", () => {
  const begin = 1099511627776;
  const end = begin + 3 / 4096;
  const times = Float64Array.of(begin, end, begin + 1);
  const coefficients = Float64Array.of(0, 4096, 0, 0, 20, 0, 0, 0);
  assert.deepEqual(cutCurveNumbers({ kind: "place", width: 1, times, coefficients }, { begin, end }), [[0, 4096, 0, 0]]);
  const start = 70368744177664;
  for (const second of [start, start + 0.5, start + 1]) {
    const step = stepBeside({ start, end: start + 1 }, second);
    assert.ok(step.start < step.end && step.start >= start && step.end <= start + 1);
  }
  let reported = 0;
  assert.deepEqual(listSwingKnots(0, 1, 0.25, { near: 0 }), [0.25, 0.5, 0.75]);
  const knots = listSwingKnots(0, 1, 1 / 64, { near: 1 / 16, unresolvedSwing: () => ++reported });
  assert.equal(reported, 1);
  assert.ok(knots.length > 0 && knots.every((t, i) => t - (knots[i - 1] ?? 0) > 1 / 16 && t < 1));
  const limited = listSwingKnots(0, 1, 1e-20, { near: 0, unresolvedSwing: () => ++reported });
  assert.ok(limited.length < 65536);
  assert.equal(reported, 2);
});

test("free acceleration integrates a cubic twice with the same impulse after subdivision", () => {
  const world = { frame: prepareLevelFrame(up), gravity, fall: 10, near: 0, fine: 0, tolerance: 1e-6, close: 1e-6 };
  const force = { kind: "place", width: 3, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0) } as const;
  const run = (from: number, to: number) => stepMassDrive({
    begin: 0, end: 1, law: "free", holders: [], pushes: [], joins: [],
    source: { phase: 0, interval: { start: 0, end: 1 }, mass: 1, contacts: [], inner: null,
      applied: [{ statement: 0, force, moment: null }] },
  }, from, to, 0, true, world);
  const start = { place: zero, rate: zero };
  for (const end of [run(0, 1)(start), run(0.5, 1)(run(0, 0.5)(start))]) {
    assert.ok(Math.abs(end.place.x - 0.05) < 1e-14);
    assert.equal(end.rate.x, 0.25);
  }
});

test("a shallow crossing is interior in either order, even beside a parallel pair", () => {
  const a = { ...zero, x: -10000 };
  const b = { ...zero, x: 10000 };
  for (const z of [0.005, -0.005]) {
    const c = { ...a, z };
    const d = { ...b, z: -z };
    for (const { pointA, pointB } of [closestPointsBetweenSegments(a, b, c, d), closestPointsBetweenSegments(d, c, b, a)])
      for (const p of [pointA, pointB]) assert.ok(Math.abs(p.x) + Math.abs(p.z) < 1e-10);
    const { pointA, pointB } = closestPointsBetweenSegments(a, b, c, { ...b, z });
    assert.deepEqual([pointA, pointB], [a, c]);
  }
});

test("two independent leads settle both place and rate while a stronger parallel lead wins", () => {
  const axis = { ...zero, x: 1 };
  const diagonal = { ...zero, x: Math.SQRT1_2, z: Math.SQRT1_2 };
  const lead = (x: typeof axis) => ({ level: [x], upright: null });
  const rest = { place: zero, rate: zero };
  const moving = { place: { ...zero, x: 0.02 }, rate: axis };
  const given = followMassLeads([lead(axis), lead(diagonal)], rest, [moving, rest], null);
  assert.ok(Math.abs(given.place.x - 0.02) + Math.abs(given.place.z + 0.02) < 1e-14);
  assert.deepEqual(given.rate, { x: 1, y: 0, z: -1 });
  assert.deepEqual(followMassLeads([lead(axis), lead(axis)], rest, [moving, rest], null), rest);
});

test("an unconstrained load cannot spend the stronger rank's reserve on the weaker one", () => {
  const ask = { x: 1, z: 0, gains: [1], spare: 0.0005, weight: 1e6 };
  const rows = [{ ...ask, rank: 0, miss: 0.02 }, { ...ask, rank: 1, miss: 0 }];
  for (const asks of [rows, rows.slice().reverse()]) {
    const moved = shiftLoads([{ share: 1, sides: [] }], asks, 1e-9);
    assert.ok(moved && Math.abs(moved[0]!.x - 0.02) <= ask.spare + 1e-9);
  }
});

test("translating a support keeps the signed miss and returns pressure in world metres", () => {
  for (const x of [0, 1099511627776]) {
    const contacts = [{ relation: 0, normal: up, friction: 1, share: null, pull: null,
      most: null, force: null, habit: null, corners: [-1, 1].flatMap((z) =>
        [{ x: x - 1, y: 0, z }, { x: x + 1, y: 0, z }]) }];
    const reader = prepareBearingReader(contacts, gravity, 1e-6);
    for (const offset of [0, 1 + 1 / 128]) {
      const centre = { ...up, x: x + offset };
      const expected = 1 - offset;
      for (const exact of [false, true]) {
        const reserve = reader.read({ force: { ...up, y: 10 }, moment: zero }, centre, exact);
        assert.ok(reserve.success && reserve.value === expected);
      }
      const answer = measureMassSupport({ gravity, centre, contacts, mass: 1, force: zero, moment: zero,
        turning: zero, acceleration: zero, tolerance: 1e-6, loads: true });
      assert.ok(answer.success && answer.value.reserve === expected);
      if (!offset) assert.equal(answer.value.loads?.[0]?.point.x, x);
      assert.ok(answer.value.edges.some((edge) => edge.normal.x === 1 && edge.most === x + 1));
    }
  }
});
