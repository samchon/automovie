import type { IAutoMovieMotionInterval, IAutoMovieResolvedRig, IAutoMovieRigidTransform } from "@automovie/interface";
import { AutoMovieKinematicsRigAdmission } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bodySpeed } from "./bodySpeed";
import { bodySpeedBound } from "./bodySpeedBound";
import { compareBodies } from "./compareBodies";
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

test("an even speed just below the limit is still although its bound is above, and one above it is not", (): void => {
  const interval: IAutoMovieMotionInterval = { start: 2, end: 6 };
  function spans(speed: number): IAutoMovieMotionInterval[] {
    return stillSpans(interval, 1.5, 1, (): number => speed, (): number => 2 * speed);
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
  assert.deepEqual(stillSpans({ start: 0, end: 3 }, 1.5, 2, speed, bound), []);
});

test("only a rest of the asked length is given, to an eighth of that length", (): void => {
  // Still from 1 s to 4 s, else 1 m/s.
  function bound(start: number, end: number): number {
    return start >= 1 && end <= 4 ? 0 : 1;
  }
  const [span, ...others]: IAutoMovieMotionInterval[] = stillSpans({ start: 0, end: 5 }, 1.5, 0.1, (at): number => bound(at, at), bound);
  assert.ok(span && !others.length);
  assert.ok(span.start >= 1 && span.start <= 1 + 1.5 / 8 && span.end <= 4 && span.end >= 4 - 1.5 / 8);
  assert.deepEqual(stillSpans({ start: 0, end: 5 }, 3.1, 0.1, (at): number => bound(at, at), bound), []);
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
  assert.deepEqual(compareBodies(before, after, "translation", 0), { number: 0, change: 0 });
  assert.deepEqual(compareBodies(before, after, "values"), { number: 0, change: 30 });
  assert.deepEqual(compareBodies({ values: new Float64Array(), frames: before.frames }, { values: new Float64Array(), frames: after.frames }, "values"),
    { number: -1, change: 0 });
});
