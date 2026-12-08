import {
  nclose,
  vclose,
} from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieEngineMotionRide,
  AutoMovieEngineQuaternion,
} from "../index";
import {
  type IAutoMovieMotionFrameSample,
  type IAutoMovieMotionRide,
  type IAutoMovieRigidTransform,
  type IAutoMovieVector3,
} from "@automovie/interface";

describe("AutoMovieEngineMotionRide.prepareBase", (): void => {
  const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  /** Supply a site frame and its world acceleration. */
  function sample(
    transform: IAutoMovieRigidTransform,
    acceleration: IAutoMovieVector3,
  ): IAutoMovieMotionFrameSample {
    return { transform, velocity: ZERO, angularVelocity: ZERO, acceleration };
  }

  /**
   * Carry a seat-relative root in world space and read its world balance lean.
   *
   * Scenarios:
   *
   * 1. The root inherits seat yaw after a noncommuting local pitch. Read a
   *    stationary and a turned seat in either order using one preparation.
   * 2. Braking along world −Z tips up toward −Z even when the seat faces +X.
   *    Vertical acceleration leaves the angle unchanged.
   * 3. Half share halves the angle. Zero share, vertical-only acceleration
   *    and zero acceleration give identity lean.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names the seat and world frames, the orientation order and the lean cases.
   * @evidence contracts/development/testing.md#behavioral-verification Reuses prepared readers with literal site frames and world accelerations.
   * @evidence contracts/development/testing.md#independent-expectations Right-angle basis turns give the carried position and axes. The balance triangle for a/g = 1/2 gives the expected tip and angle.
   */
  test("inherits the seat and leans against its acceleration", (): void => {
    const quarter: number = Math.SQRT1_2;
    const gravity: number = 9.8;
    const offset: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0.5, z: 0.2 },
      rotation: { x: quarter, y: 0, z: 0, w: quarter },
    };
    const carry = AutoMovieEngineMotionRide.prepareBase({
      offset,
      share: 1,
      gravity,
    });
    const seat: IAutoMovieRigidTransform = {
      position: { x: 5, y: 1, z: 0 },
      rotation: { x: 0, y: quarter, z: 0, w: quarter },
    };
    const stopped: IAutoMovieRigidTransform = {
      position: ZERO,
      rotation: AutoMovieEngineQuaternion.identity(),
    };
    const braking: IAutoMovieMotionFrameSample = sample(seat, {
      x: 0,
      y: 2,
      z: -4.9,
    });
    const angle: number = (Math.atan(0.5) * 180) / Math.PI;
    for (const turned of [true, false, true]) {
      const result: IAutoMovieMotionRide.IResult = carry(
        turned ? braking : sample(stopped, ZERO),
      );
      const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        result.root.rotation,
        { x: 0, y: 0, z: 1 },
      );
      const rootUp: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        result.root.rotation,
        { x: 0, y: 1, z: 0 },
      );
      assert.ok(
        vclose(
          result.root.position,
          turned ? { x: 5.2, y: 1.5, z: 0 } : offset.position,
          1e-12,
        ) &&
          vclose(forward, { x: 0, y: -1, z: 0 }, 1e-12) &&
          vclose(
            rootUp,
            turned ? { x: 1, y: 0, z: 0 } : { x: 0, y: 0, z: 1 },
            1e-12,
          ),
        `the carried root follows the ${turned ? "turned" : "stationary"} seat`,
      );
      const leanUp: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        result.lean,
        { x: 0, y: 1, z: 0 },
      );
      assert.ok(
        nclose(result.angle, turned ? angle : 0, 1e-12) &&
          vclose(
            leanUp,
            turned
              ? { x: 0, y: 2 / Math.sqrt(5), z: -1 / Math.sqrt(5) }
              : { x: 0, y: 1, z: 0 },
            1e-12,
          ),
        `world balance with ${turned ? "braking" : "zero acceleration"}`,
      );
    }

    const half = AutoMovieEngineMotionRide.prepareBase({
      offset,
      share: 0.5,
      gravity,
    });
    const rigid = AutoMovieEngineMotionRide.prepareBase({
      offset,
      share: 0,
      gravity,
    });
    assert.ok(
      nclose(half(braking).angle, angle / 2, 1e-12),
      "half share halves the world lean angle",
    );
    for (const result of [
      rigid(braking),
      carry(sample(seat, { x: 0, y: 2, z: 0 })),
    ])
      assert.ok(
        result.angle === 0 &&
          result.lean.x === 0 &&
          result.lean.y === 0 &&
          result.lean.z === 0 &&
          result.lean.w === 1,
        "the base rides without lean",
      );
  });
});
