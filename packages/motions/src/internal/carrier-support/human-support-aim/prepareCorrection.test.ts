import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanSupportAim,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";


import { prepareOf } from "../human-support-carry/prepareOf";
import { prepareCorrection } from "./prepareCorrection";

/** Rounding of a few trigonometric products, degrees. */
const ROUNDING: number = 1e-9;

/** Degrees per radian. */
const DEGREES: number = 180 / Math.PI;

/** An eye 1.6 m up aiming 10 m ahead along +z, the arms allowed 30 degrees. */
const AIM: IAutoMovieMotionHumanSupportAim.IAim = {
  pivot: { x: 0, y: 1.6, z: 0 },
  target: { x: 0, y: 1.6, z: 10 },
  arms: 30,
};

/** The support's frame at the act's start. */
const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieCoreQuaternion.identity(),
};

/** A turn about world up. */
const yawRotation = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });

/** The carry of a support that moved from `STILL` to `to`. */
function carried(to: IAutoMovieRigidTransform): IAutoMovieMotionHumanSupportCarry.ICarry {
  return prepareOf(STILL, (t: number) => (t === 0 ? STILL : to))(1);
}

describe("prepareCorrection", () => {
  const correction = prepareCorrection(AIM);

  test("asks nothing of a still support", () => {
    const still = correction(carried(STILL));
    assert.ok(Math.abs(still.yaw) <= ROUNDING && Math.abs(still.pitch) <= ROUNDING);
  });

  test("turns the line back to the target after the support slides aside", () => {
    // 1 m to the right of a target 10 m ahead.
    const slide = correction(carried({ ...STILL, position: { x: 1, y: 0, z: 0 } }));
    assert.ok(Math.abs(slide.yaw - Math.atan2(-1, 10) * DEGREES) <= ROUNDING);
    assert.ok(Math.abs(slide.pitch) <= ROUNDING);
  });

  test("lowers the line after the support rises", () => {
    const lift = correction(carried({ ...STILL, position: { x: 0, y: 1, z: 0 } }));
    assert.ok(Math.abs(lift.yaw) <= ROUNDING);
    assert.ok(Math.abs(lift.pitch - Math.atan2(-1, 10) * DEGREES) <= ROUNDING);
  });

  test("undoes a turn in place within half a turn either way", () => {
    assert.ok(Math.abs(correction(carried({ ...STILL, rotation: yawRotation(90) })).yaw + 90) <= ROUNDING);
    // A 200-degree turn is undone by 160 degrees the other way, not 200.
    assert.ok(Math.abs(correction(carried({ ...STILL, rotation: yawRotation(200) })).yaw - 160) <= ROUNDING);
    assert.ok(Math.abs(correction(carried({ ...STILL, rotation: yawRotation(-200) })).yaw + 160) <= ROUNDING);
  });

  test("reads the carried pivot once per correction", () => {
    const carry = carried({ ...STILL, position: { x: 1, y: 0, z: 0 } });
    let points: number = 0;
    const counted: IAutoMovieMotionHumanSupportCarry.ICarry = {
      ...carry,
      point: (p: IAutoMovieVector3): IAutoMovieVector3 => {
        ++points;
        return carry.point(p);
      },
    };
    const reads = [counted, counted, counted].map(correction);
    assert.equal(points, 3);
    assert.deepEqual(reads[0], reads[2]);
  });
});
