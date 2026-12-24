import type { IAutoMovieMotionInterval, IAutoMovieResolvedRig, IAutoMovieRigidTransform } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bodySpeed } from "./bodySpeed";
import { compareBodies } from "./compareBodies";
import { looseSpeed } from "./looseSpeed";
import { stillSpans } from "./stillSpans";

const UNTURNED: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/** A thin rod of 2 m and 3 kg along x whose origin is one end. */
function rod(known: boolean): IAutoMovieResolvedRig {
  const rig: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> = AutoMovieKinematicsRigAdmission.admit({ rig: {
    type: "rig", id: "rod", location: { file: "rigs.ts", line: 1, column: 1 }, materials: [],
    links: [{ id: "rod", solids: [], mass: known ? {
      mass: 3, centre: { x: 1, y: 0, z: 0 }, moments: { x: 0, y: 1, z: 1 }, products: { x: 0, y: 0, z: 0 },
    } : null }],
  } });
  assert.ok(rig.success);
  return rig.value;
}

test("a rod that turns about its end has the energy of its mass", (): void => {
  const rig: IAutoMovieResolvedRig = rod(true);
  for (const { rotation } of [UNTURNED, { rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } }]) {
    const speed: number | null = bodySpeed(rig, {
      frames: Float64Array.of(5, 0, 0, rotation.x, rotation.y, rotation.z, rotation.w), velocities: Float64Array.of(0, 0, 0, 0, 90, 0),
    });
    // The square of the speed is the mean of (w x)^2 over the length: w^2 4 / 3.
    assert.ok(Math.abs(speed! - Math.PI / Math.sqrt(3)) < 1e-12);
  }
  assert.equal(bodySpeed(rod(false), { frames: Float64Array.of(0, 0, 0, 0, 0, 0, 1), velocities: new Float64Array(6) }), null);
  assert.equal(bodySpeed(rig, { frames: Float64Array.of(0, 0, 0, 0, 0, 0, 1), velocities: null }), null);
});

test("a span is still up to the limit, and not above it", (): void => {
  const interval: IAutoMovieMotionInterval = { start: 2, end: 6 };
  function spans(speed: number): IAutoMovieMotionInterval[] {
    return stillSpans(interval, 1.5, 1 / 24, 1, (): number => speed);
  }
  assert.deepEqual(spans(1), [interval]);
  assert.deepEqual(spans(1.1), []);
});

test("a swing is no still span although it rests at some of the frames", (): void => {
  // 10 degrees at 4 Hz: at rest at every third frame.
  function speed(second: number): number {
    return Math.abs(10 * 8 * Math.PI * Math.sin(8 * Math.PI * second));
  }
  assert.deepEqual(stillSpans({ start: 0, end: 3 }, 1.5, 1 / 24, 2, speed), []);
});

test("only a rest of the asked length is given, to one frame at each end", (): void => {
  // Still from 1 s to 4 s, else 1 m/s.
  function speed(second: number): number {
    return second >= 1 && second <= 4 ? 0 : 1;
  }
  const [span, ...others]: IAutoMovieMotionInterval[] = stillSpans({ start: 0, end: 5 }, 1.5, 0.07, 0.1, speed);
  assert.ok(span && !others.length);
  assert.ok(span.start >= 1 && span.start <= 1.07 && span.end <= 4 && span.end >= 3.93);
  assert.deepEqual(stillSpans({ start: 0, end: 5 }, 3.1, 0.07, 0.1, speed), []);
});

test("a cloth is as fast as its points are in the mean", (): void => {
  // One of two points rests, and the other one goes 5 m/s.
  assert.ok(Math.abs(looseSpeed(Float32Array.of(0, 0, 0, 0, 3, 4)) - 5 / Math.SQRT2) < 1e-12);
  assert.equal(looseSpeed(new Float32Array()), 0);
});

test("a limb that jumps over a cut is found although the root stays", (): void => {
  const before: Parameters<typeof compareBodies>[0] =
    { values: Float64Array.of(0, 4), frames: Float64Array.of(0, 1, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1) };
  const after: Parameters<typeof compareBodies>[0] = { values: Float64Array.of(30, 3.5),
    frames: Float64Array.of(0, 1, 0, 0, 0, 0, 1, 1, 1, 0.2, Math.sin(Math.PI / 12), 0, 0, Math.cos(Math.PI / 12)) };
  const turned: ReturnType<typeof compareBodies> = compareBodies(before, after, "rotation");
  assert.equal(turned.number, 1);
  assert.ok(Math.abs(turned.change - Math.PI / 6) < 1e-7);
  assert.deepEqual(compareBodies(before, after, "translation"), { number: 1, change: 0.2 });
  assert.deepEqual(compareBodies(before, after, "translation", [0]), { number: 0, change: 0 });
  assert.deepEqual(compareBodies(before, after, "values", [1]), { number: 1, change: 0.5 });
  assert.deepEqual(compareBodies(before, after, "values"), { number: 0, change: 30 });
  assert.deepEqual(compareBodies({ values: new Float64Array(), frames: before.frames }, { values: new Float64Array(), frames: after.frames }, "values"),
    { number: -1, change: 0 });
});
