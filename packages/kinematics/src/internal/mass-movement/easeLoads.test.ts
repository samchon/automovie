import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMassPoint } from "./IMassPoint";
import type { IMassStretch } from "./IMassStretch";
import { easeLoads } from "./easeLoads";
import { prepareLevelFrame } from "./prepareLevelFrame";
import { sortSeconds } from "./sortSeconds";
import { writeMassRecords } from "./writeMassRecords";

/** Rise for 0.2 s from rest to 1.962 m/s, then fall freely. */
function leave(first: number, step?: { second: number; after: number }) {
  const fall = 9.81;
  const up = (y: number) => ({ x: 0, y, z: 0 });
  const stretches = (["borne", "free"] as const).map((law, phase): IMassStretch => {
    const [begin, end] = phase ? [0.2, 0.6] as const : [0, 0.2] as const;
    return {
      law, begin, end, holders: [], pushes: [], joins: [],
      source: {
        phase, interval: { start: begin, end }, mass: 20, applied: [], inner: null,
        contacts: phase ? [] : [{ moves: null, at: {
          relation: 0, corners: [up(0)], normal: up(1), friction: 0.6, most: null, share: null, force: null, habit: null, pull: null,
        } }],
      },
    };
  });
  const jerk = step ? 0 : 2 * (fall - first) / 0.2;
  const since = (t: number) => step ? Math.max(0, t - step.second) : 0;
  const jump = step ? step.after - first : 0;
  const rise = (t: number) => 0.42 + t * t * (first / 2 + t * jerk / 6) + jump * since(t) * since(t) / 2;
  const read = (second: number): IMassPoint => {
    const t = second - 0.2;
    return t <= 0
      ? { place: up(rise(second)), rate: up(second * (first + second * jerk / 2) + jump * since(second)) }
      : { place: up(rise(0.2) + t * (1.962 - t * fall / 2)), rate: up(1.962 - t * fall) };
  };
  const seconds = step ? [0, step.second, 0.2, 0.6] : [0, 0.2, 0.6];
  let reads = 0;
  const eased = easeLoads(
    { stretches, wants: [], end: null, base: null }, { fall, near: 1e-9, tolerance: 0.001 },
    [[], []], { seconds, read: (second) => { ++reads; return read(second); } }, [false, false],
  );
  assert.ok(reads <= 5 + 3 * (seconds.length - 2), `${reads} reads for ${seconds.length - 2} cubics`);
  assert.equal(eased.seconds.length, seconds.length + 5);
  return { read, eased, stretches };
}

test.each([12, -4.62])("the reversed rise starts at zero load for either slope (%s m/s² at rest)", (first) => {
  const rise = leave(first);
  const stretches = [...rise.stretches].reverse().map((stretch, phase): IMassStretch => {
    const [begin, end] = phase ? [0.4, 0.6] as const : [0, 0.4] as const;
    return { ...stretch, begin, end, source: { ...stretch.source, phase, interval: { start: begin, end } } };
  });
  const read = (second: number): IMassPoint => {
    const { place, rate } = rise.read(second === 0.4 ? 0.2 : 0.6 - second);
    return { place, rate: { ...rate, y: -rate.y } };
  };
  let reads = 0;
  const eased = easeLoads(
    { stretches, wants: [], end: null, base: null }, { fall: 9.81, near: 1e-9, tolerance: 0.001 },
    [[], []], { seconds: [0, 0.4, 0.6], read: (second) => { ++reads; return read(second); } }, [false, false],
  );
  assert.ok(reads <= 20, `landing stopBehind + roomForPush should use closed-form root (<= 20 reads), got ${reads}`);
  assert.equal(eased.seconds.length, 8);
  assert.deepEqual(eased.landings, new Set([0.4]));
  assert.deepEqual(eased.releases, new Set());
  for (const second of [0, 0.4, 0.6])
    for (const side of ["left", "right"] as const)
      assert.deepEqual(eased.read(second, side), read(second));
  const zero = { x: 0, y: 0, z: 0 };
  const [air, landing] = writeMassRecords(
    Int32Array.of(0), stretches, { ...eased, seconds: sortSeconds(eased.seconds, 1e-9) },
    { frame: prepareLevelFrame({ x: 0, y: 1, z: 0 }), gravity: { x: 0, y: -9.81, z: 0 }, near: 1e-9, tolerance: 0.001 },
    () => ({ force: zero, moment: zero }),
  );
  assert.equal(air!.load, null);
  const force = landing!.load!.force;
  assert.equal(force.coefficients[4], 0, "the smooth landing has no instantaneous vertical reaction");
  for (const second of force.times)
    for (const side of ["left", "right"] as const) {
      const value = new Float64Array(3);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(force, second, side, value, null);
      assert.ok(value[1]! >= -1e-6, `${value[1]} N at ${second} s on the ${side}`);
      if (second === 0.4) assert.ok(Math.abs(value[1]!) <= 1e-6);
    }
});

/**
 * Land at 0.4 s with a shear that changes.
 *
 * @param curl Coefficient of the fourth power of the time since the landing in both level ways.
 *   No cubic follows it.
 */
function land(
  lean: boolean,
  curl: number,
  inner: IMassStretch["source"]["inner"],
  riseKnots: readonly number[] = [],
) {
  const rise = leave(12);
  const stretches = [...rise.stretches].reverse().map((stretch, phase): IMassStretch => {
    const [begin, end] = phase ? [0.4, 0.6] as const : [0, 0.4] as const;
    return { ...stretch, begin, end, source: { ...stretch.source, phase, inner: phase ? inner : null, interval: { start: begin, end } } };
  });
  const read = (second: number): IMassPoint => {
    const { place, rate } = rise.read(second === 0.4 ? 0.2 : 0.6 - second);
    const t = second - 0.4;
    const h = Math.max(0, t);
    const [way, pace] = [curl * h * h * h * h, 4 * curl * h * h * h];
    return {
      place: { x: 0.2 - t + h * h * (0.25 + 2 * h) + way, y: place.y, z: 0.1 + t / 2 - h * h * (0.5 + h) + way },
      rate: { x: -1 + h * (0.5 + 6 * h) + pace, y: -rate.y, z: 0.5 - h * (1 + 3 * h) + pace },
    };
  };
  const eased = easeLoads(
    { stretches, wants: [], end: null, base: null }, { fall: 9.81, near: 1e-9, tolerance: 0.001 },
    [[], []], { seconds: [0, 0.4, 0.6], read }, [false, lean], [0, 0.4, ...riseKnots, 0.6],
  );
  const zero = { x: 0, y: 0, z: 0 };
  const [, landing] = writeMassRecords(
    Int32Array.of(0), stretches, { ...eased, seconds: sortSeconds([...eased.seconds, ...riseKnots], 1e-9) },
    { frame: prepareLevelFrame({ x: 0, y: 1, z: 0 }), gravity: { x: 0, y: -9.81, z: 0 }, near: 1e-9, tolerance: 0.001 },
    () => ({ force: zero, moment: zero }),
  );
  return { eased, landing };
}

test.each([
  ["still", null],
  ["turning", { kind: "place", width: 3, times: Float64Array.of(0.4, 0.6), coefficients: Float64Array.of(0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) }],
] as const)("a landing over a lean that no cubic follows bears no shear without weight (%s)", (_, inner) => {
  const { force } = land(true, 40, inner).landing!.load!;
  for (const axis of [0, 1, 2])
    assert.ok(Math.abs(force.coefficients[4 * axis]!) <= 1e-6, `${force.coefficients[4 * axis]} N along axis ${axis}`);
});

test("the first rise knot sets the shear of a landing before the next lean knot", () => {
  const { landing } = land(true, 40, null, [0.408]);
  assert.equal(landing!.centre.times[1], 0.408);
  const { force } = landing!.load!;
  for (const axis of [0, 1, 2])
    assert.ok(Math.abs(force.coefficients[4 * axis]!) <= 1e-6, `${force.coefficients[4 * axis]} N along axis ${axis}`);
});

test.each([false, true])("a landing with changing shear closes all three acceleration components (leaning %s)", (lean) => {
  const { eased, landing } = land(lean, 0, null);
  const force = landing!.load!.force;
  for (const axis of [0, 1, 2]) assert.ok(force.coefficients[4 * axis] === 0);
  const at = new Float64Array(3);
  const speed = new Float64Array(3);
  for (const second of [0.4, (0.4 + force.times[1]!) / 2, force.times[1]!, 0.6]) {
    const side = second === 0.6 ? "left" : "right";
    const expected = eased.read(second, side);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(landing!.centre, second, side, at, speed);
    for (const [i, name] of (["x", "y", "z"] as const).entries()) {
      assert.ok(Math.abs(at[i]! - expected.place[name]) < 1e-13);
      assert.ok(Math.abs(speed[i]! - expected.rate[name]) < 1e-12);
    }
  }
});

test("the load taken from a lighter part of the push stays within what it bears", () => {
  const { read, eased } = leave(-4.62);
  // Without a shorter run the correction at 0.04 s takes 11.35 N/kg
  // from 10.962 N/kg of support. This part of the rise must stay intact.
  for (const second of [0, 0.04, 0.2, 0.4])
    assert.deepEqual(eased.read(second, "right"), read(second));
  assert.ok(eased.read(0.15, "right").place.y < read(0.15).place.y);
});

test("a rise limited by the earlier reaction spreads the last peak before release", () => {
  const { read, eased, stretches } = leave(-4.62);
  const zero = { x: 0, y: 0, z: 0 };
  const [record] = writeMassRecords(
    Int32Array.of(0), stretches, { ...eased, seconds: sortSeconds(eased.seconds, 1e-9) },
    { frame: prepareLevelFrame({ x: 0, y: 1, z: 0 }), gravity: { x: 0, y: -9.81, z: 0 }, near: 1e-9, tolerance: 0.001 },
    () => ({ force: zero, moment: zero }),
  );
  const force = record!.load!.force;
  const value = new Float64Array(3);
  const peak = 20 * (3 * 9.81 + 4.62);
  // The original linear reaction falls to a third of its maximum at the
  // far end of the correction. Splitting its peak must preserve momentum.
  for (const second of force.times)
    for (const side of ["left", "right"] as const) {
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(force, second, side, value);
      assert.ok(value[1]! >= -1e-8 && value[1]! <= 10 * peak / 9 + 1e-8, String(value[1]));
      if (second < 0.2) assert.ok(value[1]! > 0, `lost support at ${second}`);
      else assert.ok(Math.abs(value[1]!) <= 1e-8);
    }
  // The velocity and position integrals of the recorded force must
  // reproduce the intended release independently of the playback reader.
  let velocity = 0;
  let height = read(0).place.y;
  for (let i = 0; i + 1 < force.times.length; ++i) {
    const dt = force.times[i + 1]! - force.times[i]!;
    const acceleration = force.coefficients[12 * i + 4]! / 20 - 9.81;
    const jerk = force.coefficients[12 * i + 5]! / 20;
    height += dt * (velocity + dt * (acceleration / 2 + dt * jerk / 6));
    velocity += dt * (acceleration + dt * jerk / 2);
  }
  assert.ok(Math.abs(height - read(0.2).place.y) < 1e-12);
  assert.ok(Math.abs(velocity - read(0.2).rate.y) < 1e-12);
  for (const t of [0, 0.2, 0.6]) assert.deepEqual(eased.read(t, "left"), read(t));
});

test("a push that already bears the full correction keeps all five pieces", () => {
  const { read, eased } = leave(-2);
  // The rise ends with 2 * 9.81 + 2 m/s² upward, all of which and the weight the flight lacks.
  const correction = 3 * 9.81 + 2;
  // At two fifths from the edge the displacement is 4/225 and its rate is zero.
  const point = eased.read(0.12, "right");
  assert.ok(Math.abs(point.place.y - read(0.12).place.y + correction * (0.2 * 0.2) * 4 / 225) < 1e-12);
  assert.ok(Math.abs(point.rate.y - read(0.12).rate.y) < 1e-12);
});

test.each([-2, -4.62, 12])("a release has no force and no shear left at its edge, whatever way the push goes (%s m/s² at rest)", (first) => {
  const { read: rise, stretches } = leave(first);
  // A level way whose acceleration changes too: 1.5 + 4 t ahead and -(1 + 6 t) aside, up to 0.2 s and none behind it.
  const read = (second: number): IMassPoint => {
    const { place, rate } = rise(second);
    const t = Math.min(second, 0.2);
    const [x, z] = [t * t * (0.75 + (2 * t) / 3), -t * t * (0.5 + t)];
    const [u, w] = [t * (1.5 + 2 * t), -t * (1 + 3 * t)];
    return { place: { x: x + u * (second - t), y: place.y, z: z + w * (second - t) }, rate: { x: u, y: rate.y, z: w } };
  };
  const eased = easeLoads(
    { stretches, wants: [], end: null, base: null }, { fall: 9.81, near: 1e-9, tolerance: 0.001 },
    [[], []], { seconds: [0, 0.2, 0.6], read }, [false, false],
  );
  assert.deepEqual(eased.releases, new Set([0.2]));
  assert.deepEqual(eased.landings, new Set());
  const zero = { x: 0, y: 0, z: 0 };
  const [record] = writeMassRecords(
    Int32Array.of(0), stretches, { ...eased, seconds: sortSeconds(eased.seconds, 1e-9) },
    { frame: prepareLevelFrame({ x: 0, y: 1, z: 0 }), gravity: { x: 0, y: -9.81, z: 0 }, near: 1e-9, tolerance: 0.001 },
    () => ({ force: zero, moment: zero }),
  );
  const value = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(record!.load!.force, 0.2, "left", value, null);
  // The mass has 20 kg. Half of the change over 1/4096 of the push would leave up to 0.06 N.
  for (const [axis, force] of value.entries())
    assert.ok(Math.abs(force) <= 1e-8, `${force} N along axis ${axis}`);
});

test("a falling push uses the one-sided force at release", () => {
  const { read, eased } = leave(12);
  // 12 - 21.9 t gives 7.62 m/s² at release. The last 1/4096
  // of the push averages 4.38/8192 m/s² more than that.
  const removed = (read(0.12).place.y - eased.read(0.12, "right").place.y) * 225 / (4 * 0.2 * 0.2);
  assert.ok(Math.abs(removed - 17.43) < 1e-12, String(removed));
});

test("a jump of the load inside the first fifth keeps both sides of the written force nonnegative", () => {
  const second = 0.19;
  const after = 30;
  const before = (1.962 - (0.2 - second) * after) / second;
  // Without a shorter run, 2/3 of 39.81 N/kg is taken from 18.56 N/kg
  // on the left. The right side of the same knot can bear that change.
  const { eased, stretches } = leave(before, { second, after });
  const zero = { x: 0, y: 0, z: 0 };
  const [record] = writeMassRecords(
    Int32Array.of(0), stretches, { ...eased, seconds: sortSeconds(eased.seconds, 1e-9) },
    { frame: prepareLevelFrame({ x: 0, y: 1, z: 0 }), gravity: { x: 0, y: -9.81, z: 0 }, near: 1e-9, tolerance: 0.001 },
    () => ({ force: zero, moment: zero }),
  );
  const force = record!.load!.force;
  assert.ok(force.times.includes(second));
  const at = (t: number, side: "left" | "right") => {
    const value = new Float64Array(3);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(force, t, side, value, null);
    return value[1]!;
  };
  for (const t of force.times)
    for (const side of ["left", "right"] as const)
      assert.ok(at(t, side) >= -1e-6, `${at(t, side)} N at ${t} s on the ${side}`);
  assert.ok(Math.abs(at(second, "right") - at(second, "left") - 20 * (after - before)) < 1e-6);
  assert.ok(Math.abs(at(0.2, "left")) <= 0.1);
});

test("extra horizontal knots alongside verticalSeconds preserve single-cubic ADDED easing and constant roomForPush reads", () => {
  // first = -2 gives N(0) = 7.81 < needed = 10.54, while N(0.04) = 12.57 >= 10.54.
  // On one vertical cubic ADDED keeps all five equal pieces over 0.2 s; polluting cuts
  // with horizontal lean knots previously broke cuts.length === 1 and switched to LIMITED.
  const { read, eased: preview, stretches } = leave(-2);
  const verticalSeconds = [0, 0.2, 0.6];
  const runWithExtra = (extraCount: number) => {
    const extra = Array.from({ length: extraCount }, (_, i) => 0.01 + (0.18 * i) / Math.max(1, extraCount - 1));
    const seconds = sortSeconds([...verticalSeconds, ...extra], 1e-9);
    let reads = 0;
    const eased = easeLoads(
      { stretches, wants: [], end: null, base: null },
      { fall: 9.81, near: 1e-9, tolerance: 0.001 },
      [[], []],
      { seconds, read: (second) => { ++reads; return read(second); } },
      [true, false],
      verticalSeconds,
    );
    return { eased, reads };
  };
  const small = runWithExtra(8);
  const large = runWithExtra(16);
  // N vs 2N extra horizontal knots must not inflate roomForPush vertical reads.
  assert.equal(small.reads, large.reads, `extra horizontal knots inflated reads: ${small.reads} vs ${large.reads}`);
  assert.ok(small.reads <= 12, `expected constant single-cubic reads, got ${small.reads}`);
  // Must match the single-cubic preview ADDED profile at every interior instant.
  for (const t of [0.04, 0.08, 0.12, 0.16, 0.19]) {
    assert.ok(
      Math.abs(small.eased.read(t, "right").place.y - preview.read(t, "right").place.y) < 1e-12,
      `height mismatch at ${t}`,
    );
    assert.ok(
      Math.abs(small.eased.read(t, "right").rate.y - preview.read(t, "right").rate.y) < 1e-12,
      `rate mismatch at ${t}`,
    );
  }
});
