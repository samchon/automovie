import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTolerance,
} from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieRigLooseMatter } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsSurfaceRolling } from "../../services/AutoMovieKinematicsSurfaceRolling";
import { knotCurve } from "../least-work/knotCurve";
import { readKnot } from "../least-work/readKnot";
import { viewPieces } from "../motion-measuring/viewPieces";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { drawCart } from "../test/drawCart";
import { drawWheel } from "../test/drawWheel";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { boundSlip } from "./boundSlip";
import { listRollSections } from "./listRollSections";
import { placeRolling } from "./placeRolling";
import { readRoller } from "./readRoller";
import { readRolling } from "./readRolling";
import { rollBody } from "./rollBody";
import { staysNear } from "./staysNear";
import { writeRolled } from "./writeRolled";

const radius = 0.25;
const wheel = drawWheel({ kind: "cylinder", radius });

/** A single contact on a straight cubic, with no other movement of the wheel. */
function drive(rig: IAutoMovieRig, frame: string, direction: number, moving = false) {
  const open = { type: "open" } as const;
  const { staging, motion, numberOf } = playStated({
    end: 2,
    bodies: [
      { id: "ground", rig: GROUND_RIG, fixed: !moving, place: [[0, 0, 0, moving ? 2 * direction : 0], 0, 0] },
      { id: "cart", rig, place: [[0, 0, 0, 2 * direction], radius, 0] },
    ],
    statements: [{
      type: "relation", id: "turns", meet: "surfaces",
      during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      a: { type: "body", body: "ground", frame: "top" }, b: { type: "body", body: "cart", frame },
      hold: { turnX: open, turnY: open, turnZ: open },
    }],
  });
  const statement = numberOf("turns");
  const pieces = viewPieces(staging, motion);
  const read = (stated: readonly number[]) => {
    const answer = acceptStaged(readRolling({
      staging, statement, stated: stated.map((coordinate) => ({ body: 1, coordinate })),
    }));
    assert.ok(answer);
    return answer;
  };
  const turn = (cuts: readonly number[]) => {
    const { coordinates } = read([]);
    const { corrections } = acceptStaged(rollBody({
      staging, pieces, body: 1, taken: [],
      leads: cuts.slice(1).map((end, i) => ({
        statement, coordinates, interval: { start: cuts[i]!, end }, shifts: false, turns: false, pivot: null,
      })),
    }));
    return (second: number, index: number) => {
      const entry = corrections.find(({ interval }) => interval.start < second && second <= interval.end);
      assert.ok(entry);
      const curve = entry.coordinates[index];
      return curve ? -readKnot(curve, second, "left").value[0]! * Math.PI / 180 * radius : 0;
    };
  };
  return { staging, motion, statement, pieces, read, turn };
}

function coveredWheel(fixed: readonly IAutoMovieRigLooseMatter.IFixed[]): IAutoMovieRig {
  return {
    ...wheel,
    loose: [{
      type: "sheet", id: "cover", material: "rubber", fixed, thickness: 0.001,
      density: 0.3, stretch: 100, shear: 40, bend: 0,
      rest: Float64Array.of(0, 0, 0, 0.1, 0, 0, 0, 0.1, 0), triangles: Uint32Array.of(0, 1, 2),
    }],
    sites: [{
      ...wheel.sites![0]!,
      on: {
        type: "loose", id: "cover", points: [{ index: 0, weight: 1 }],
        rotation: { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
      },
      surface: { type: "line", closed: false, radius, points: [{ x: -0.05, y: 0, z: 0 }, { x: 0.05, y: 0, z: 0 }] },
    }],
  };
}

test.each([-1, 1])("a pinned tread takes the wheel axis in direction %i", (sign) => {
  for (const fixed of [
    { link: "wheel", points: Uint32Array.of(0, 1, 2) },
    { link: "wheel", points: Uint32Array.of(2, 0, 1), at: Float64Array.of(-0.1, 0, 0, 0, 0, 0, 0, 0.1, 0) },
  ]) {
    const { staging, statement, pieces, turn, read } = drive(coveredWheel([fixed]), "tread", sign);
    assert.equal(staging.statements[statement]!.frames[1]!.type, "loose");
    assert.deepEqual([...read([]).coordinates], [0]);
    assert.equal(read([0]).driven, true);
    assert.deepEqual([...read([0]).coordinates], []);
    const at = AutoMovieKinematicsSurfaceRolling.place({ staging, statement, pieces, second: 1, side: "right" });
    assert.ok(at);
    assert.ok(Math.abs(at.position.x - sign * 2) < 1e-12);
    assert.ok(Math.abs(at.position.y - radius) < 1e-12);
    for (const cuts of [[0, 2], [0, 0.45, 1.25, 2]]) {
      const distance = turn(cuts);
      for (const second of [0.25, 1, 2])
        assert.ok(Math.abs(distance(second, 0) - sign * 2 * second ** 3) < 0.00025);
    }
  }
});

test.each([false, true])("a pinned tread reads slip in both orders with moving support %s", (moving) => {
  const rig = coveredWheel([{ link: "wheel", points: Uint32Array.of(0, 1, 2) }]);
  const { staging, motion, statement } = drive(rig, "tread", 1, moving);
  const reader = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion }));
  const frames = staging.statements[statement]!.frames;
  const tread = frames[1]!;
  assert.equal(tread.type, "loose");
  const offset = {
    ...tread, transform: { ...tread.transform, position: { x: 0.02, y: 0.06, z: 0 } },
  };
  for (const side of [0, 1]) {
    const touch = AutoMovieKinematicsSurfaceRolling.prepareTouch({
      bodies: motion.bodies, a: side ? offset : frames[0]!, b: side ? frames[0]! : offset, still: 1e-6,
    });
    for (const second of [0.5, 1]) {
      const seen = acceptStaged(touch(reader.read({ second, rates: true })));
      assert.equal(seen.state, moving ? "holds" : "slides");
      assert.ok(Math.abs(seen.slip - (moving ? 0 : 6 * second ** 2)) < 1e-10);
      assert.ok(Math.abs(seen.point.y) < 1e-10);
    }
  }
});

test("prepared rolling reads a pinned neighbourhood once and drops it on replacement and undo", () => {
  const base = drive(coveredWheel([{ link: "wheel", points: Uint32Array.of(0, 1, 2) }]), "tread", 1);
  const changed = drive(coveredWheel([]), "tread", 1);
  const read = placeRolling.prepare();
  let visits = 0;
  const staging = {
    ...base.staging,
    statements: base.staging.statements.map((one, i) => i !== base.statement ? one : {
      ...one, get frames() { ++visits; return one.frames; },
    }),
  };
  const at = (second: number) => read({
    staging, statement: base.statement, pieces: base.pieces, second, side: "right",
  });
  for (const count of [8, 16]) {
    const prior = visits;
    for (let i = 0; i < count; ++i) {
      const second = ((i + 1) * 7 % count) / count;
      assert.ok(Math.abs(at(second)!.position.x - 2 * second ** 3) < 1e-12);
    }
    assert.equal(visits - prior, 1);
    assert.equal(read({
      staging: changed.staging, statement: changed.statement, pieces: changed.pieces, second: 1, side: "left",
    }), null);
  }
});

test("neither a free neighbour nor two different carriers define a tread axis", () => {
  for (const fixed of [
    [],
    [{ link: "wheel", points: Uint32Array.of(0, 1) }],
    [{ link: "wheel", points: Uint32Array.of(0, 1) }, { link: "axle", points: Uint32Array.of(2) }],
  ]) {
    const { staging, statement } = drive(coveredWheel(fixed), "tread", 1);
    const answer = AutoMovieKinematicsSurfaceRolling.read({ staging, statement, stated: [] });
    assert.equal(answer.success, false);
    if (!answer.success) assert.equal(answer.errors[0]!.kind, "unsupported");
  }
});

test.each([8, 16])("a fixed axle follows a reversing cubic for %i seconds in one piece", (end) => {
  const { staging, pieces, statement, read } = drive(wheel, "tread", 1);
  const interval = { start: 0, end };
  const times = Float64Array.of(0, end);
  // Travel u - u^3 metres, u = t / end. The wheel returns to its initial
  // angle with a nonzero rate, so the two endpoint values alone cannot fit it.
  const path = {
    kind: "place" as const, width: 3 as const, times,
    coefficients: Float64Array.of(0, 1 / end, 0, -1 / (end * end * end), radius, 0, 0, 0, 0, 0, 0, 0),
  };
  let reads = 0;
  const { corrections } = acceptStaged(rollBody({
    staging, body: 1, taken: [],
    pieces: pieces.map((one) => one.body === 1
      ? { ...one, interval, get place() { ++reads; return path; } }
      : { ...one, interval }),
    leads: [{ statement, interval, coordinates: read([]).coordinates, shifts: false, turns: false, pivot: null }],
  }));
  assert.equal(corrections.length, 1);
  const turn = corrections[0]!.coordinates[0];
  assert.ok(turn);
  assert.deepEqual(turn.times, times);
  assert.ok(reads > 0 && reads <= 8, String(reads));
  for (const u of [0, 0.25, 0.5, 0.75, 1]) {
    const { value, rate } = readKnot(turn, end * u, u === 1 ? "left" : "right");
    assert.ok(Math.abs(-radius * AutoMovieGeometryMath.radians(value[0]!) - (u - u * u * u)) < 1e-13);
    assert.ok(Math.abs(-radius * AutoMovieGeometryMath.radians(rate[0]!) - (1 - 3 * u * u) / end) < 1e-13);
  }
});

test("a fixed root can carry a wheel that spins between three stationary readings", () => {
  const { staging, pieces, statement } = drive(wheel, "tread", 0);
  const roller = readRoller(staging, statement);
  assert.ok(roller && typeof roller !== "string");
  // The axle turns through 90 degrees in the first half second. Its
  // instantaneous speed vanishes at 0, 1 and 2 seconds.
  const bound = boundSlip({
    staging: { ...staging, bodies: staging.bodies.map((one) => ({ ...one, fixed: true })) },
    roller, interval: { start: 0, end: 2 }, allowed: 0.001,
    pieces: pieces.map((one) => one.body === 1 ? {
      ...one, coordinates: [{
        kind: "scalar", width: 1, times: Float64Array.of(0, 0.5, 2),
        coefficients: Float64Array.of(0, 0, 1080, -1440, 90, 0, 0, 0),
      }],
    } : one),
  });
  assert.ok(bound && bound.most >= radius * Math.PI / 2, JSON.stringify(bound));
});

test("neighbouring clock readings cannot hide a metre of slip", () => {
  const { staging, pieces, statement } = drive(wheel, "tread", 1);
  const roller = readRoller(staging, statement);
  assert.ok(roller && typeof roller !== "string");
  const interval = { start: 1, end: 1 + Number.EPSILON };
  const bound = boundSlip({
    staging, roller, interval, allowed: 0.001,
    pieces: pieces.map((one) => one.body === 1 ? {
      ...one, interval,
      place: {
        kind: "place", width: 3, times: Float64Array.of(interval.start, interval.end),
        coefficients: Float64Array.of(0, 1 / Number.EPSILON, 0, 0, radius, 0, 0, 0, 0, 0, 0, 0),
      },
    } : one),
  });
  assert.ok(bound === null || bound.most >= 1, JSON.stringify(bound));
});

test("a cubic departure vanishes at both ends and in the middle", () => {
  const zero = {
    kind: "scalar" as const, width: 1 as const,
    times: Float64Array.of(0, 1), coefficients: new Float64Array(4),
  };
  // t (t - 1/2) (t - 1) reaches sqrt(3) / 36 between the readings.
  const bent = { ...zero, coefficients: Float64Array.of(0, 0.5, -1.5, 1) };
  assert.equal(staysNear(zero, bent, 0.048), false);
  assert.equal(staysNear(zero, bent, 0.049), true);
});

test("without a lead or a body there are no rolling reads", () => {
  const { staging, pieces, statement } = drive(wheel, "tread", 1);
  let reads = 0;
  const lead = {
    get statement() { ++reads; return statement; },
    interval: { start: 0, end: 2 }, coordinates: Int32Array.of(0), shifts: false, turns: false, pivot: null,
  };
  for (const empty of [true, false]) {
    const answer = AutoMovieKinematicsSurfaceRolling.roll({
      staging, body: 1, taken: [], leads: empty ? [] : [lead],
      pieces: empty ? pieces.map((one) => ({ ...one, get body() { ++reads; return one.body; } })) : [],
    });
    assert.deepEqual(acceptStaged(answer).corrections, []);
    assert.equal(reads, 0);
  }
});

test("a support translating with the axle contributes no spin", () => {
  const { staging, pieces, statement, read } = drive(wheel, "tread", 1, true);
  const interval = { start: 0, end: 2 };
  const { corrections } = acceptStaged(rollBody({
    staging, body: 1, pieces, taken: [],
    leads: [{ statement, interval, coordinates: read([]).coordinates, shifts: false, turns: false, pivot: null }],
  }));
  for (const one of corrections) {
    const spin = one.coordinates[0];
    if (spin) assert.ok(Math.abs(readKnot(spin, 2, "left").value[0]!) <= staging.staging.tolerance.angle);
  }
});

test("a wheel on a cubic goes as far with a split contact as without it", () => {
  for (const direction of [1, -1]) {
    const { turn } = drive(wheel, "tread", direction);
    for (const cuts of [[0, 2], [0, 0.45, 1.25, 2]]) {
      const distance = turn(cuts);
      for (const second of [0.1, 0.45, 0.75, 1.25, 1.99, 2]) {
        const error = distance(second, 0) - 2 * direction * second * second * second;
        assert.ok(Math.abs(error) <= (second === 2 ? 0.00025 : 0.0005), JSON.stringify({ direction, cuts, second, error }));
      }
    }
  }
});

test.each([[1, false], [-1, false], [1, true], [-1, true]] as const)(
  "a released wheel keeps rolling after its first support disappears in direction %i with joint %s",
  (sign, joint) => {
    const open = { type: "open" } as const;
    const transverse = (3 * radius ** 2 + (2 * radius / 5) ** 2) / 12;
    const rigid = {
      ...wheel, joints: [],
      links: [{
        ...wheel.links[1]!,
        mass: {
          mass: 1, centre: TRIAL_ORIGIN.position, products: TRIAL_ORIGIN.position,
          moments: { x: transverse, y: transverse, z: radius ** 2 / 2 },
        },
      }],
    };
    const { staging, motion, numberOf } = playStated({
      end: 3, instants: { off: 1, on: 2 },
      bodies: [
        { id: "first", rig: GROUND_RIG, fixed: false },
        { id: "second", rig: GROUND_RIG, fixed: true },
        { id: "wheel", rig: joint ? wheel : rigid, place: [[0, sign * radius], radius, 0] },
      ],
      statements: ["first", "second"].map((id, index) => ({
        type: "relation" as const, id, meet: "surfaces" as const,
        ...(index ? { begin: { over: 0, clear: 0 } } : {}),
        during: { type: "interval" as const, from: { type: "instant" as const, id: index ? "on" : "start" },
          to: index ? null : { type: "instant" as const, id: "off" } },
        a: { type: "body" as const, body: id, frame: "top" },
        b: { type: "body" as const, body: "wheel", frame: "tread" },
        hold: { turnX: open, turnY: open, turnZ: open },
      })),
    });
    const original = viewPieces(staging, motion);
    const own = original.find(({ body }) => body === 2)!;
    const early = { start: 0, end: 1 };
    const angle = joint ? 0 : -sign / 2;
    const attitude = knotCurve("attitude", [1, 3].map((second) => ({
      second, value: [0, 0, AutoMovieGeometryMath.sin(angle), AutoMovieGeometryMath.cos(angle)],
      rate: [0, 0, 0, 0],
    })));
    const pieces = [
      { ...original.find(({ body }) => body === 0)!, interval: early },
      { ...own, interval: early },
      { ...own, interval: { start: 1, end: 3 }, attitude },
    ];
    const { corrections } = acceptStaged(rollBody({
      staging, pieces, body: 2, taken: [{ second: 1, coordinate: -1 }],
      leads: [early, { start: 2, end: 3 }].map((interval, i) => ({
        statement: numberOf(i ? "second" : "first"), interval,
        coordinates: joint ? Int32Array.of(0) : new Int32Array(),
        shifts: false, turns: !joint, pivot: null,
      })),
    }));
    for (const second of [1, 1.5, 3]) {
      const part = corrections.find(({ interval, attitude, coordinates }) =>
        interval.start < second && second <= interval.end && (joint ? coordinates[0] : attitude));
      if (joint) {
        assert.ok(part?.coordinates[0]);
        const turn = AutoMovieGeometryMath.radians(readKnot(part.coordinates[0], second, "left").value[0]!);
        assert.ok(Math.abs(turn + sign * second) <= 0.001);
      } else {
        const delta = part?.attitude ? readKnot(part.attitude, second, "left").value : [0, 0, 0, 0];
        const expected = -sign * Math.min(second, 1) - sign * Math.max(0, second - 2);
        const base = second > 1 ? angle : 0;
        const z = AutoMovieGeometryMath.sin(base) + delta[2]!;
        const w = AutoMovieGeometryMath.cos(base) + delta[3]!;
        const dot = z * AutoMovieGeometryMath.sin(expected / 2) + w * AutoMovieGeometryMath.cos(expected / 2);
        const length = Math.hypot(delta[0]!, delta[1]!, z, w);
        assert.ok(Math.abs(length - 1) <= 0.001);
        assert.ok(Math.abs(dot) / length >= AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(staging.staging.tolerance.angle) / 2));
      }
    }
  },
);

test("the tread cannot turn alone when a part of its share is fixed", () => {
  const cart = drawCart(["a", "b", "c"].map((id) => ({ id, radius })));
  for (const ids of ["abc", "cab", "bca"]) {
    const parts = Array.from(ids, (id) => ({ coordinate: { of: "hub-" + id }, share: id === "a" ? 0 : 0.5 }));
    const { read, turn } = drive({ ...cart, shares: [{ id: "axle", parts }] }, "tread-c", 1);
    const fixed = read([1]);
    assert.equal(fixed.driven, true);
    assert.deepEqual(Array.from(fixed.coordinates), []);
    for (const stated of [[], [0]]) {
      const free = read(stated);
      assert.equal(free.driven, false);
      assert.deepEqual(Array.from(free.coordinates), [1, 2]);
    }
    const distance = turn([0, 2]);
    assert.equal(distance(2, 0), 0);
    for (const index of [1, 2]) assert.ok(Math.abs(distance(2, index) - 16) <= 0.00025, ids);
  }
});

test("rolling sections keep declaration order without consulting every relation at each border", () => {
  const { staging, statement } = drive(wheel, "tread", 1);
  const roller = readRoller(staging, statement);
  assert.ok(roller && typeof roller !== "string");
  for (const count of [32, 64]) {
    let reads = 0;
    const leads = Array.from({ length: count }, (_, i): Parameters<typeof listRollSections>[0][number] => ({
      lead: { roller, round: true, shifts: false, turns: false, coordinates: [0], pivot: TRIAL_ORIGIN.position },
      get interval() { ++reads; return { start: count - i - 1, end: count - i }; },
    }));
    const long = { lead: { ...leads[0]!.lead }, interval: { start: 1, end: count + 1 } };
    const sections = listRollSections([...leads, long], count + 2, [0.5, 1, count, count + 3]);
    assert.equal(sections.length, count + 3);
    assert.ok(reads > 0 && reads <= 2 * count, JSON.stringify({ reads, count }));
    for (const { interval, leads: active } of sections) {
      const wanted = [...leads, long].filter((one) => one.interval.start <= interval.start && one.interval.end >= interval.end);
      assert.equal(active.length, wanted.length);
      wanted.forEach(({ lead }, i) => assert.equal(active[i], lead));
    }
  }
});

test("writing rolling visits just the stretches of each piece in either piece order", () => {
  const { staging, pieces } = drive(wheel, "tread", 1);
  for (const count of [32, 64]) {
    let reads = 0;
    const view = (second: number) => ({
      get second() { ++reads; return second; },
      added: Float64Array.of(second), root: TRIAL_ORIGIN,
    });
    const stretches = Array.from({ length: count }, (_, i) => [view(i), view(i + 1)]);
    const parts = stretches.map((_, i) => ({
      ...pieces.find(({ body }) => body === 1)!, interval: { start: i, end: i + 1 },
    }));
    for (const order of [parts, parts.slice().reverse()]) {
      reads = 0;
      const answers = writeRolled({
        staging, pieces: order, body: 1, stretches, led: new Set([0]), movesRoot: false, jumps: new Set(), reach: radius,
      });
      assert.ok(typeof answers !== "string");
      assert.equal(answers.length, count);
      assert.ok(reads > 0 && reads <= 16 * count, JSON.stringify({ count, reads }));
      answers.forEach(({ coordinates, interval }, index) => {
        assert.deepEqual(interval, order[index]!.interval);
        assert.equal(readKnot(coordinates[0]!, interval.end, "left").value[0], interval.end);
      });
    }
  }
});

test("rollBody and writeRolled preserve composed root and rim accuracy across split sections at withheld times, extrema, and seam sides", () => {
  const open = { type: "open" } as const;
  const transverse = (3 * radius ** 2 + (2 * radius / 5) ** 2) / 12;
  const rigid = {
    ...wheel,
    joints: [],
    links: [{
      ...wheel.links[1]!,
      mass: {
        mass: 1,
        centre: TRIAL_ORIGIN.position,
        products: TRIAL_ORIGIN.position,
        moments: { x: transverse, y: transverse, z: radius ** 2 / 2 },
      },
    }],
  };
  // Accelerating cubic translation x(t) = 1.5 * t^3 on [0, 1.5] s -> total travel 5.0625 m (> 3 full revolutions).
  const end = 1.5;
  const runComposed = (cuts: readonly number[], angleTol: number, distTol: number) => {
    const { staging, motion, numberOf } = playStated({
      end,
      tolerance: { distance: distTol, angle: angleTol, time: 0.001 },
      bodies: [
        { id: "ground", rig: GROUND_RIG, fixed: true },
        { id: "wheel", rig: rigid, place: [[0, 0, 0, 1.5], radius, 0] },
      ],
      statements: [{
        type: "relation",
        id: "turns",
        meet: "surfaces",
        during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
        a: { type: "body", body: "ground", frame: "top" },
        b: { type: "body", body: "wheel", frame: "tread" },
        hold: { turnX: open, turnY: open, turnZ: open },
      }],
    });
    const statement = numberOf("turns");
    const rawPieces = viewPieces(staging, motion);
    let placeReads = 0;
    const pieces = rawPieces.map((one) => {
      if (one.body !== 1 || one.place === null) return one;
      const basePlace = one.place;
      return {
        ...one,
        get place() {
          ++placeReads;
          return basePlace;
        },
      };
    });
    const { corrections } = acceptStaged(rollBody({
      staging,
      pieces,
      body: 1,
      taken: [],
      leads: cuts.slice(1).map((to, i) => ({
        statement,
        interval: { start: cuts[i]!, end: to },
        coordinates: new Int32Array(),
        shifts: false,
        turns: true,
        pivot: null,
      })),
    }));
    const attPart = corrections.find((one) => one.attitude !== null);
    assert.ok(attPart?.attitude);
    let maxDegErr = 0;
    let maxRimErr = 0;
    let withinPolicy = true;
    const rimLocal = { x: 0, y: -radius, z: 0 };
    // Measure at withheld interior times, extrema, and both sides of every interior section seam.
    const probes: readonly (readonly [number, "left" | "right"])[] = [
      [0.13, "right"],
      [0.37, "right"],
      [0.5, "left"],
      [0.5, "right"],
      [0.73, "right"],
      [1.0, "left"],
      [1.0, "right"],
      [1.27, "right"],
      [1.49, "left"],
      [1.5, "left"],
    ];
    for (const [second, side] of probes) {
      const delta = readKnot(attPart.attitude, second, side).value;
      const candRawQ = { x: delta[0]!, y: delta[1]!, z: delta[2]!, w: 1 + delta[3]! };
      const exactAngle = -(1.5 * second * second * second) / radius;
      const exactQ = {
        x: 0,
        y: 0,
        z: AutoMovieGeometryMath.sin(exactAngle / 2),
        w: AutoMovieGeometryMath.cos(exactAngle / 2),
      };
      const degErr = AutoMovieGeometryTolerance.rotationErrorDegrees(candRawQ, exactQ);
      const candQ = AutoMovieGeometryQuaternion.normalize(candRawQ);
      const candRim = AutoMovieGeometryQuaternion.rotateVector(candQ, rimLocal);
      const exactRim = AutoMovieGeometryQuaternion.rotateVector(exactQ, rimLocal);
      const rimErr = AutoMovieGeometryTolerance.positionError(candRim, exactRim);
      if (
        !AutoMovieGeometryTolerance.withinRotation(candRawQ, exactQ) ||
        !AutoMovieGeometryTolerance.withinPosition(candRim, exactRim, radius)
      ) {
        withinPolicy = false;
      }
      if (degErr > maxDegErr) maxDegErr = degErr;
      if (rimErr > maxRimErr) maxRimErr = rimErr;
    }
    return {
      placeReads,
      knots: attPart.attitude.times.length,
      maxDegErr,
      maxRimErr,
      withinPolicy,
    };
  };

  const unsplitPolicy = runComposed(
    [0, end],
    AutoMovieGeometryTolerance.POLICY.maxRotationDegrees,
    AutoMovieGeometryTolerance.positionTolerance(radius),
  );
  const splitPolicy = runComposed(
    [0, 0.5, 1.0, end],
    AutoMovieGeometryTolerance.POLICY.maxRotationDegrees,
    AutoMovieGeometryTolerance.positionTolerance(radius),
  );
  const splitTight = runComposed([0, 0.5, 1.0, end], 0.05, 0.0005 * radius);
  for (const res of [unsplitPolicy, splitPolicy]) {
    assert.equal(res.withinPolicy, true, `composed failed shared comparator: ${JSON.stringify(res)}`);
  }
  assert.ok(splitTight.maxDegErr <= 0.05 && splitTight.maxRimErr <= 0.0005 * radius);
  assert.ok(
    splitPolicy.knots < splitTight.knots && splitPolicy.placeReads < splitTight.placeReads,
    `expected policy split (${JSON.stringify(splitPolicy)}) to do less work than tight (${JSON.stringify(splitTight)})`,
  );
});
