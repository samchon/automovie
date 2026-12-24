import type { IAutoMovieMotionInterval, IAutoMovieResolvedRig, IAutoMovieRigidTransform } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bodySpeed } from "./bodySpeed";
import { bodySpeedBound } from "./bodySpeedBound";
import { bodySpeedChange } from "./bodySpeedChange";
import { compareBodies } from "./compareBodies";
import type { IStillMeasure } from "./IStillMeasure";
import { looseMeasure } from "./looseMeasure";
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
  const bound: number = bodySpeedBound(rig, [{ link: 0, speed: Math.PI, turn: 90 }]);
  assert.ok(bound >= Math.PI / Math.sqrt(3));
  assert.equal(bodySpeed(rod(false), { frames: Float64Array.of(0, 0, 0, 0, 0, 0, 1), velocities: new Float64Array(6) }), null);
  assert.equal(bodySpeed(rig, { frames: Float64Array.of(0, 0, 0, 0, 0, 0, 1), velocities: null }), null);
  assert.equal(bodySpeedBound(rod(false), [{ link: 0, speed: 2, turn: 90 }]), 2);
  assert.equal(bodySpeedBound(rig, []), Infinity);
});

test("a speed changes by no more than what its links gain and what they jump", (): void => {
  const rig: IAutoMovieResolvedRig = rod(true);
  // Half a second of 4 m/s2 without a turn, and a jump of 1 m/s.
  assert.ok(Math.abs(bodySpeedChange(rig, [{ link: 0, turn: 0, acceleration: 4, spin: 0, leap: 1 }], 0.5) - 3) < 1e-12);
  // From rest to 90 degrees per second about its end within 2 s, the rod gains pi / sqrt(3) m/s.
  assert.ok(bodySpeedChange(rig, [{ link: 0, turn: 90, acceleration: 0, spin: 45, leap: 0 }], 2) >= Math.PI / Math.sqrt(3));
  assert.equal(bodySpeedChange(rod(false), [{ link: 0, turn: 0, acceleration: 2, spin: 0, leap: 0 }], 0.5), 1);
  assert.equal(bodySpeedChange(rig, [], 1), Infinity);
});

test("an even speed just below the limit is still although its bound is above, and one above it is not", (): void => {
  const interval: IAutoMovieMotionInterval = { start: 2, end: 6 };
  function spans(speed: number): IAutoMovieMotionInterval[] {
    return stillSpans(interval, 1.5, 1, [{ speed: (): number => speed, bound: (): number => 2 * speed, change: (): number => 0 }]);
  }
  assert.deepEqual(spans(0.9), [interval]);
  assert.deepEqual(spans(1.1), []);
});

test("a swing that comes to rest at every reading of a grid is no still span", (): void => {
  // 10 degrees at 4 Hz: at rest at every eighth of a second, and so at every quarter.
  const fastest: number = 10 * 8 * Math.PI;
  function speed(second: number): number {
    return Math.abs(fastest * Math.sin(8 * Math.PI * second));
  }
  function bound(start: number, end: number): number {
    const crest: number = 1 / 16 + Math.ceil((start - 1 / 16) * 8) / 8;
    return crest <= end ? fastest : Math.max(speed(start), speed(end));
  }
  function change(start: number, end: number): number {
    return fastest * 8 * Math.PI * (end - start) / 2;
  }
  assert.deepEqual(stillSpans({ start: 0, end: 3 }, 1.5, 2, [{ speed, bound, change }]), []);
  // A second measure that rests does not hide the first.
  const rest: IStillMeasure = { speed: (): number => 0, bound: (): number => 0, change: (): number => 0 };
  assert.deepEqual(stillSpans({ start: 0, end: 3 }, 1.5, 2, [rest, { speed, bound, change }]), []);
});

test("only a rest of the asked length is given, to an eighth of that length", (): void => {
  // Still from 1 s to 4 s, else 1 m/s.
  function bound(start: number, end: number): number {
    return start >= 1 && end <= 4 ? 0 : 1;
  }
  const measure: IStillMeasure = { speed: (at): number => bound(at, at), bound, change: (): number => 1 };
  const [span, ...others]: IAutoMovieMotionInterval[] = stillSpans({ start: 0, end: 5 }, 1.5, 0.1, [measure]);
  assert.ok(span && !others.length);
  assert.ok(span.start >= 1 && span.start <= 1 + 1.5 / 8 && span.end <= 4 && span.end >= 4 - 1.5 / 8);
  assert.deepEqual(stillSpans({ start: 0, end: 5 }, 3.1, 0.1, [measure]), []);
});

test("a cloth is as fast as its points are in the mean, over every step", (): void => {
  // Of two points one rests and one goes 0.3 m in 0.5 s from rest to rest, then stays.
  const { speed, bound, change }: IStillMeasure = looseMeasure([{ interval: { start: 1, end: 2 }, step: 0.5, points: 2,
    places: Float32Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0.3, 0, 0, 0, 0, 0, 0.3, 0, 0), speeds: new Float32Array(18) }]);
  // The parabola of its speed has the control values 0, 1.8 and 0 m/s, and half of its square counts.
  const most: number = 1.8 / Math.SQRT2;
  for (const answer of [speed(1.2), bound(1.2, 1.3), bound(0, 3), bound(1.4, 1.6)]) assert.ok(Math.abs(answer - most) < 1e-6);
  for (const answer of [speed(1.7), bound(1.5, 2), bound(3, 4), change(1.1, 1.3)]) assert.equal(answer, 0);
  const single: IStillMeasure = looseMeasure([{ interval: { start: 0, end: 1 }, step: 1, points: 1,
    places: Float32Array.of(5, 0, 0), speeds: Float32Array.of(0, 3, 4) }]);
  assert.equal(single.speed(0.5), 5);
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
