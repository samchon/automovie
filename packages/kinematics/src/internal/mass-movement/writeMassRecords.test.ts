import { nrows } from "@automovie/config";
import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import type { IMassStretch } from "./IMassStretch";
import type { IMassWorld } from "./IMassWorld";
import { prepareLevelFrame } from "./prepareLevelFrame";
import { tellUnknownAxles } from "./tellUnknownAxles";
import { writeMassRecords } from "./writeMassRecords";

test("a sixth-degree applied moment survives four zero samples and an independent cut", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const up = { ...zero, y: 1 };
  const curve = (axis: number, terms: readonly number[]) => {
    const coefficients = new Float64Array(12);
    coefficients.set(terms, 4 * axis);
    return { kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients } as const;
  };
  const at = curve(0, [0, 1 / 3, -4 / 3, 1]);
  const force = curve(1, [0, 96, -240, 144]);
  const interval = { start: 0, end: 1 };
  const source = { phase: 0, interval, mass: 1, contacts: [], applied: [{ statement: 0, at, force, moment: null }], inner: null };
  const missed: number[] = [];
  const limited = writeMassRecords(Int32Array.of(0), [{
    begin: 0, end: 1, joins: [], pushes: [], holders: [], law: "borne", source,
  }], { seconds: [0, 1], read: () => ({ place: zero, rate: zero }) }, {
    frame: prepareLevelFrame(up), gravity: { ...zero, y: -10 }, near: 0.125, tolerance: 1e-100,
    unresolvedMoment: (_from, _to, count) => missed.push(count),
  }, () => ({ force: zero, moment: zero }));
  assert.ok(limited[0]!.centre.times.length <= 5);
  assert.ok(missed.length === 1 && missed[0]! > Number.MAX_SAFE_INTEGER);
  for (const seconds of [[0, 1], [0, 0.5, 1]]) {
    const [record] = writeMassRecords(Int32Array.of(0), [{
      begin: 0, end: 1, joins: [], pushes: [], holders: [], law: "borne", source,
    }], { seconds, read: () => ({ place: zero, rate: zero }) }, {
      frame: prepareLevelFrame(up), gravity: { ...zero, y: -10 }, near: 0, tolerance: 1e-6,
    }, () => ({ force: zero, moment: zero }));
    assert.ok(record?.load);
    for (let i = 0; i <= 128; ++i) {
      const t = i / 128;
      const wanted = -t * (t - 1 / 3) * (t - 1) * 144 * t * (t - 2 / 3) * (t - 1);
      assert.ok(Math.abs(evaluateStagedCurve(record.load.moment, t)[2]! - wanted) <= 1e-5);
    }
    const contact = {
      moves: null, passes: { along: curve(0, [1]), least: null, most: null },
      at: { relation: 0, normal: up, corners: [zero], friction: 1, most: null, share: null, force: null, habit: null, pull: null },
    };
    for (const top of [0, 1]) {
      const load = { ...record.load, force: curve(0, [0, 4 * top, -4 * top]) };
      const findings = tellUnknownAxles({ phases: [{ ...source, contacts: [contact] }] }, [{ ...record, load }], 10);
      assert.equal(findings.length, top);
    }
  }
});

test("a free mass record allocates only the time and centre buffers", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const bodies: Int32Array = Int32Array.of(2);
  const world: IMassWorld = {
    frame: prepareLevelFrame({ x: 0, y: 1, z: 0 }),
    gravity: { x: 0, y: -8, z: 0 }, fall: 8, tolerance: 1e-6, near: 0, fine: 0, close: 1e-6,
  };
  const seconds: number[] = Array.from({ length: 257 }, (_, i) => i / 256);
  for (const law of ["borne", "free"] as const) {
    const stretch: IMassStretch = {
      begin: 0, end: 1, joins: [], pushes: [], holders: law === "borne" ? [1] : [], law,
      source: { phase: 0, interval: { start: 0, end: 1 }, mass: 2, contacts: [], applied: [], inner: null },
    };
    let allocated: number | undefined;
    const before: number = process.memoryUsage().arrayBuffers;
    const [record] = writeMassRecords(bodies, [stretch], {
      seconds,
      read: (second) => {
        allocated ??= process.memoryUsage().arrayBuffers - before;
        return { place: { x: second, y: 1, z: 0 }, rate: { x: 1, y: 0, z: 0 } };
      },
    }, world, () => ({ force: zero, moment: zero }));
    const { centre, load } = record!;
    assert.ok(nrows([evaluateStagedCurve(centre, 0.75)], [[0.75, 1, 0]], 1e-6));
    if (law === "borne") {
      assert.ok(load);
      assert.ok(nrows([
        evaluateStagedCurve(load.force, 0.5), evaluateStagedCurve(load.moment, 0.5),
      ], [[0, 16, 0], [0, 0, 0]], 1e-6));
    } else {
      assert.equal(load, null);
      assert.ok(allocated! <= centre.times.byteLength + centre.coefficients.byteLength, String(allocated));
    }
  }
});

test.each([[16, 8], [32, 8], [1, 131072]] as const)(
  "ordered mass stretches visit their knots linearly and keep both rates at a cut (%i by %i)",
  (count, parts): void => {
    const zero = { x: 0, y: 0, z: 0 };
    let visits: number = 0;
    const seconds: number[] = Array.from({ length: count * parts + 1 }, (_, i) => i / parts);
    if (count > 1)
      for (let i: number = 0; i < seconds.length; ++i)
        Object.defineProperty(seconds, i, { get: () => { ++visits; return i / parts; } });
    const stretches: IMassStretch[] = Array.from({ length: count }, (_, phase) => ({
      begin: phase, end: phase + 1, joins: [], pushes: [], holders: [], law: "free",
      source: { phase, interval: { start: phase, end: phase + 1 }, mass: 1, contacts: [], applied: [], inner: null },
    }));
    const records = writeMassRecords(Int32Array.of(0), stretches, {
      seconds,
      read: (second, side) => ({
        place: { ...zero, x: Math.abs(second - 1) },
        rate: { ...zero, x: second < 1 || (second === 1 && side === "left") ? -1 : 1 },
      }),
    }, {
      frame: prepareLevelFrame({ x: 0, y: 1, z: 0 }), gravity: zero, tolerance: 1e-6, near: 1e-10,
    }, () => ({ force: zero, moment: zero }));
    for (const [index, { centre }] of records.entries()) {
      assert.equal(centre.times.length, parts + 1);
      assert.ok(centre.times.every((second, part) => second === index + part / parts));
      for (const second of [index, index + 1])
        assert.equal(evaluateStagedCurve(centre, second, 1)[0], index === 0 ? -1 : 1);
    }
    assert.ok(visits <= 2 * seconds.length + 2 * count, String(visits));
  },
);

test("a short mass record keeps constant velocity without inventing a horizontal force", (): void => {
  const begin = 1;
  const end = begin + 4 * Number.EPSILON;
  const zero = { x: 0, y: 0, z: 0 };
  const up = { x: 0, y: 1, z: 0 };
  for (const [origin, speed] of [[1, 0.125], [1e9, 0.25], [0, 2]] as const) {
    const [record] = writeMassRecords(
      Int32Array.of(0),
      [{
        begin, end, joins: [], pushes: [], holders: [1], law: "borne",
        source: { phase: 0, interval: { start: begin, end }, mass: 70, contacts: [], applied: [], inner: null },
      }],
      {
        seconds: [begin, end],
        read: (second) => ({
          place: { x: origin + speed * (second - begin), y: 1, z: 0 },
          rate: { x: speed, y: 0, z: 0 },
        }),
      },
      {
        frame: prepareLevelFrame(up), gravity: { x: 0, y: -9.81, z: 0 }, tolerance: 1e-6, near: 0,
      },
      () => ({ force: zero, moment: zero }),
    );
    assert.ok(record?.load);
    const value = new Float64Array(3);
    const rate = new Float64Array(3);
    for (const second of [begin, (begin + end) / 2, end]) {
      const side = second === end ? "left" : "right";
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(record.centre, second, side, value, rate);
      assert.equal(value[0], origin + speed * (second - begin));
      assert.equal(rate[0], speed);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(record.load.force, second, side, value);
      assert.deepEqual(Array.from(value), [0, 70 * 9.81, 0]);
    }
  }
});

test.each([1, -1])("#8517 heavy-chain 1 ms sliver reproduces the 25.8 kN pull with up along %i y", (sign): void => {
  const begin = 0.49893674073275546;
  const end = 0.5;
  const zero = { x: 0, y: 0, z: 0 };
  const up = { x: 0, y: sign, z: 0 };
  const mass = 640;
  const runSliver = (
    y0: number, vy0: number, vym: number, y1: number, vy1: number, until = end,
  ): readonly [number, number] => {
    const [record] = writeMassRecords(
      Int32Array.of(0),
      [{
        begin,
        end: until,
        joins: [],
        pushes: [],
        holders: [],
        law: "borne",
        source: { phase: 0, interval: { start: begin, end: until }, mass, contacts: [], applied: [], inner: null },
      }],
      {
        seconds: [begin, until],
        read: (second, side) => {
          if (second === begin) return { place: { x: 0, y: y0, z: 0 }, rate: { x: 0, y: vy0, z: 0 } };
          if (second === until && side === "left") return { place: { x: 0, y: y1, z: 0 }, rate: { x: 0, y: vy1, z: 0 } };
          return { place: { x: 0, y: 0.5 * (y0 + y1), z: 0 }, rate: { x: 0, y: vym, z: 0 } };
        },
      },
      {
        frame: prepareLevelFrame(up),
        gravity: { x: 0, y: -9.81 * sign, z: 0 },
        tolerance: 1e-3,
        near: 0,
      },
      () => ({ force: zero, moment: zero }),
    );
    assert.ok(record?.load);
    const leftForce = new Float64Array(3);
    const rightForce = new Float64Array(3);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(record.load.force, begin, "right", leftForce);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(record.load.force, until, "left", rightForce);
    return [sign * leftForce[1]!, sign * rightForce[1]!];
  };

  // Exact horse-kick hindquartersTwist COM dip (7.9 um drop over 1.063 ms under positive endpoint velocities)
  // yields ~-25,781 N vertical support force (upward pull on contacts).
  const [pullWitness, closing] = runSliver(
    1.2803687176397816,
    0.001717174481834086,
    -0.011797247207305205,
    1.2803608225663543,
    0.0009208187027482556,
  );
  assert.ok(pullWitness < -20000, `expected strong #8517 pull witness (< -20000 N), got ${pullWitness}`);

  assert.ok(Math.abs(pullWitness + 25781.48) < 0.01, String(pullWitness));
  assert.ok(closing > 0);
  const [opening, reversed] = runSliver(
    1.2803608225663543, -0.0009208187027482556, 0.011797247207305205,
    1.2803687176397816, -0.001717174481834086,
  );
  assert.ok(Math.abs(reversed - pullWitness) < 0.01, String(reversed));
  assert.ok(Math.abs(opening - closing) < 0.01, String(opening));
  // The mean reaction from the first two measured rates is independent
  // of the endpoint cubic and also rules out a push-only contact.
  const mean = mass * (2 * (-0.011797247207305205 - 0.001717174481834086) / (end - begin) + 9.81);
  assert.ok(Math.abs(mean + 9990.88) < 0.01, String(mean));
  // A cubic centre gives a linear reaction. Integrate the actual first
  // half of the measured motion using the recorded middle velocity.
  const [from, to] = runSliver(
    1.2803687176397816, 0.001717174481834086, 0,
    1.28036487, -0.011797247207305205, 0.49946837036637773,
  );
  assert.ok(Math.abs((from + to) / 2 - mean) < 0.01);
  const h = end - begin;
  const least = h * (4 * 0.001717174481834086 + 2 * 0.0009208187027482556 - 9.81 * h) / 6;
  const limit = 1.2803687176397816 + least;
  assert.ok(Math.abs((limit - 1.2803608225663543) * 1e6 - 7.59023) < 0.00001);
  const [boundary, other] = runSliver(1.2803687176397816, 0.001717174481834086, 0, limit, 0.0009208187027482556);
  assert.ok(Math.abs(boundary) < 1e-3, String(boundary));
  assert.ok(other > 0);

  // Positive control: smooth constant-velocity COM over the exact same 1.063 ms sliver holds exact weight (+6278.4 N).
  const smoothRate = 0.001;
  const smoothY1 = 1.2803687176397816 + smoothRate * (end - begin);
  for (const smoothForce of runSliver(1.2803687176397816, smoothRate, smoothRate, smoothY1, smoothRate))
    assert.ok(Math.abs(smoothForce - mass * 9.81) < 1e-3, `expected smooth weight ${mass * 9.81} N, got ${smoothForce}`);
});

test.each([0, 8, -8])("a split fall at %i m/s squared has zero reaction on both sides of every cut", (gravity) => {
  const zero = { x: 0, y: 0, z: 0 };
  const up = { ...zero, y: gravity < 0 ? -1 : 1 };
  const fall = Math.abs(gravity);
  const contacts = [-1, 1].flatMap((x, a) => [-1, 1].map((z, b) => ({
    moves: null,
    at: {
      relation: 2 * a + b, normal: up, friction: 0.6, corners: [{ x, y: 0, z }],
      habit: null, most: null, share: null, force: null, pull: null,
    },
  })));
  for (const seconds of [[0, 0.5], [0, 0.25, 0.5]]) {
    const [record] = writeMassRecords(
      Int32Array.of(0), [{
        begin: 0, end: 0.5, law: "borne", holders: [], joins: [], pushes: [],
        source: { phase: 0, interval: { start: 0, end: 0.5 }, mass: 640, contacts, applied: [], inner: null },
      }], {
        seconds,
        read: (t) => ({
          place: { ...zero, y: 2 + t - fall * t * t / 2 },
          rate: { ...zero, y: 1 - fall * t },
        }),
      },
      { frame: prepareLevelFrame(up), gravity: { ...zero, y: -gravity }, tolerance: 1e-3, near: 0 },
      () => ({ force: zero, moment: zero }),
    );
    assert.ok(record?.load);
    const value = new Float64Array(3);
    for (const t of seconds) for (const side of ["left", "right"] as const) {
      if (side === "left" ? t === 0 : t === 0.5) continue;
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(record.load.force, t, side, value);
      assert.equal(value[1], 0);
    }
  }
});

test("a short smooth release piece keeps exact zero reaction at takeoff and falls back when displacement disagrees", (): void => {
  const begin = 0.6486831275720165;
  const end = 0.65;
  const h = end - begin;
  const gravity = { x: 0, y: -9.81, z: 0 };
  const mass = 60;
  const zero = { x: 0, y: 0, z: 0 };
  const stretch: IMassStretch = {
    begin, end, joins: [], pushes: [], holders: [], law: "borne",
    source: { phase: 0, interval: { start: begin, end }, mass, contacts: [], applied: [], inner: null },
  };
  // Exact cubic ending at acceleration = gravity (y: -9.81, z: 0) with nonzero jerk.
  const c3 = { x: 0, y: -120, z: 9 };
  const c2 = { x: 0, y: gravity.y / 2 - 3 * c3.y * h, z: -3 * c3.z * h };
  const u = { x: 0, y: 1.974, z: 0.07 };
  const a = { x: 0, y: 0.517, z: 0.161 };
  const sample = (t: number, mismatchY = 0) => ({
    place: {
      x: a.x,
      y: a.y + t * (u.y + t * (c2.y + t * c3.y)) + (t === h ? mismatchY : 0),
      z: a.z + t * (u.z + t * (c2.z + t * c3.z)),
    },
    rate: {
      x: u.x,
      y: u.y + t * (2 * c2.y + 3 * t * c3.y),
      z: u.z + t * (2 * c2.z + 3 * t * c3.z),
    },
  });
  const world = {
    frame: prepareLevelFrame({ x: 0, y: 1, z: 0 }),
    gravity,
    tolerance: 1e-3,
    near: 0,
  };
  const [released] = writeMassRecords(
    Int32Array.of(0), [stretch],
    { seconds: [begin, end], releases: new Set([end]), read: (s) => sample(s - begin) },
    world, () => ({ force: zero, moment: zero }),
  );
  const endForce = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(released!.load!.force, end, "left", endForce);
  for (const [axis, value] of endForce.entries())
    assert.ok(Math.abs(value) < 1e-11, `expected zero release force on axis ${axis}, got ${value}`);
  // Negative control: when the endpoint displacement does not close under free-flight gravity,
  // writeMassRecords falls back to Hermite fitting and preserves the true endpoint position and force.
  const [mismatched] = writeMassRecords(
    Int32Array.of(0), [stretch],
    { seconds: [begin, end], releases: new Set([end]), read: (s) => sample(s - begin, 1e-6) },
    world, () => ({ force: zero, moment: zero }),
  );
  const posEnd = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(mismatched!.centre, end, "left", posEnd);
  assert.ok(Math.abs(posEnd[1]! - sample(h, 1e-6).place.y) < 1e-12);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(mismatched!.load!.force, end, "left", endForce);
  assert.ok(Math.abs(endForce[1]!) > 10, `expected non-zero force on mismatched release, got ${endForce[1]}`);
});

test("unloaded landing and release pieces with tiny non-cubic lean use C² midpoint splits for exact zero edge force", (): void => {
  const gravity = { x: 0, y: -9.81, z: 0 };
  const mass = 20;
  const zero = { x: 0, y: 0, z: 0 };
  const world = {
    frame: prepareLevelFrame({ x: 0, y: 1, z: 0 }),
    gravity,
    tolerance: 1e-3,
    near: 0,
  };
  // Landing piece [1.05, 1.10]: starts at free-fall acceleration g with a tiny quartic lean residual (~2e-10 m)
  // that fails a single-cubic check yet is well below 1e-4 * g.
  const landStart = 1.05;
  const landEnd = 1.1;
  const h = landEnd - landStart;
  const landStretch: IMassStretch = {
    begin: landStart, end: landEnd, joins: [], pushes: [], holders: [], law: "borne",
    source: { phase: 0, interval: { start: landStart, end: landEnd }, mass, contacts: [], applied: [], inner: null },
  };
  const landSample = (t: number) => {
    const u = t / h;
    // Free-fall cubic + tiny quartic term 2e-10 * u^3 * (1 - u) vanishing in value/rate/accel at u=0.
    const leanX = 2e-10 * u * u * u * (1 - u);
    const leanDx = (2e-10 / h) * (3 * u * u - 4 * u * u * u);
    return {
      place: { x: 0.02 + 0.1 * t + leanX, y: 0.52 - 1.9 * t + 0.5 * gravity.y * t * t + 20 * t * t * t, z: 0 },
      rate: { x: 0.1 + leanDx, y: -1.9 + gravity.y * t + 60 * t * t, z: 0 },
    };
  };
  const [landed] = writeMassRecords(
    Int32Array.of(0), [landStretch],
    { seconds: [landStart, landEnd], landings: new Set([landStart]), read: (s) => landSample(s - landStart) },
    world, () => ({ force: zero, moment: zero }),
  );
  const landForce = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(landed!.load!.force, landStart, "right", landForce);
  assert.deepEqual(Array.from(landForce), [0, 0, 0], "exact zero reaction force at unloaded landing right");
  // Release piece [0.60, 0.65] with tiny quartic residual ending at free-fall acceleration g.
  const relStart = 0.6;
  const relEnd = 0.65;
  const relStretch: IMassStretch = {
    begin: relStart, end: relEnd, joins: [], pushes: [], holders: [], law: "borne",
    source: { phase: 0, interval: { start: relStart, end: relEnd }, mass, contacts: [], applied: [], inner: null },
  };
  const relSample = (t: number) => {
    const s = h - t;
    const u = s / h;
    const leanX = 2e-10 * u * u * u * (1 - u);
    const leanDx = -(2e-10 / h) * (3 * u * u - 4 * u * u * u);
    return {
      place: { x: 0.02 - 0.1 * s + leanX, y: 0.52 - 1.9 * s + 0.5 * gravity.y * s * s + 20 * s * s * s, z: 0 },
      rate: { x: 0.1 + leanDx, y: 1.9 - gravity.y * s - 60 * s * s, z: 0 },
    };
  };
  const [released] = writeMassRecords(
    Int32Array.of(0), [relStretch],
    { seconds: [relStart, relEnd], releases: new Set([relEnd]), read: (s) => relSample(s - relStart) },
    world, () => ({ force: zero, moment: zero }),
  );
  const relForce = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(released!.load!.force, relEnd, "left", relForce);
  assert.ok(relForce[1]! >= 0 && Math.abs(relForce[1]!) <= 1e-11, `non-negative zero release lift, got ${relForce[1]}`);
  assert.ok(Math.abs(relForce[0]!) <= 1e-11 && Math.abs(relForce[2]!) <= 1e-11, `zero lateral release force, got ${relForce}`);
});
