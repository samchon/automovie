import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";


import { SupportCarryFixture } from "../../test/motions/SupportCarryFixture";
import { posture } from "./posture";
import { prepareOf } from "./prepareOf";

const { QUARTER, ROUNDING, bench, near } = SupportCarryFixture;

describe("posture", () => {
  test("carries the root, heading and free goals but keeps a goal on a bone", () => {
    const carry = prepareOf(bench(0), bench)(2);
    const planned: IAutoMovieMotionHumanPosture = {
      root: { x: 1, y: 0.9, z: 0.5 },
      yaw: 10,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {
        leftLeg: { point: { x: 1, y: 0.08, z: 0.5 }, bend: { x: 1, y: 0.5, z: 0.8 } },
        rightArm: {
          point: { x: 1, y: 1.3, z: 0.6 },
          bend: { x: 1, y: 1.1, z: 0.4 },
          on: "chest",
        },
      },
    };
    const carried = posture(carry, planned);
    near(carried.root, { x: 3.5, y: 0.9, z: 0 });
    assert.ok(Math.abs(carried.yaw - 100) <= ROUNDING);
    near(carried.limbs.leftLeg!.point, { x: 3.5, y: 0.08, z: 0 });
    // The bend at z = 0.8 lies 0.8 m ahead of the origin, so it lands 0.8 m
    // along +x of the moved origin.
    near(carried.limbs.leftLeg!.bend, { x: 3.8, y: 0.5, z: 0 });
    assert.equal(carried.limbs.rightArm, planned.limbs.rightArm);
    assert.ok(!("leftArm" in carried.limbs) && !("rightLeg" in carried.limbs));
  });

  test("turns a free goal's rotation with the carry", () => {
    const carry = prepareOf(bench(0), bench)(2);
    const carried = posture(carry, {
      root: { x: 1, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {
        leftArm: {
          point: { x: 1, y: 1, z: 0 },
          bend: { x: 1, y: 1, z: 0 },
          rotation: AutoMovieCoreQuaternion.identity(),
        },
      },
    });
    assert.ok(
      AutoMovieCoreQuaternion.angle(carried.limbs.leftArm!.rotation!, QUARTER) <=
        ROUNDING,
    );
  });
});
