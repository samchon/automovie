import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { HUMAN_FOOT_ROTATION_PITCH } from "./HUMAN_FOOT_ROTATION_PITCH";
import { prepareHumanToeGrounded } from "./prepareHumanToeGrounded";

describe("prepareHumanToeGrounded", () => {
  let body: IAutoMovieMotionHumanBody;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
  });

  test("sets the toe tip on the support as the heel rises about the ball", () => {
    const grounded = prepareHumanToeGrounded(body, "left");
    const tip = prepareHumanFootOffset(body, "left", "toe");
    const ball: IAutoMovieVector3 = prepareHumanFootOffset(body, "left", "ball")();
    const level: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    // A level foot whose toe tip stands on the ground.
    const ankle: IAutoMovieVector3 = { x: 0, y: -tip(0).y, z: 0 };
    assert.ok(Math.abs(grounded(level, ankle, 0, 0)) < 1e-9);
    const contact: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      ankle,
      AutoMovieCoreQuaternion.rotateVector(level, ball),
    );
    for (const heel of [10, 25, 40]) {
      const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
        level,
        HUMAN_FOOT_ROTATION_PITCH(heel),
      );
      const raised: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        contact,
        AutoMovieCoreQuaternion.rotateVector(rotation, ball),
      );
      const toes: number = grounded(rotation, raised, 0, heel);
      const shown: number =
        raised.y + AutoMovieCoreQuaternion.rotateVector(rotation, tip(toes)).y;
      assert.ok(Math.abs(shown) < 1e-9, `${heel} deg: tip at ${shown} m`);
      // The toes lift as the heel does, near the foot's own turn.
      assert.ok(toes > 0 && Math.abs(toes - heel) < 15, `${heel} deg: toes ${toes}`);
    }
  });

  test("takes the nearest height for a support the tip cannot meet", () => {
    const grounded = prepareHumanToeGrounded(body, "right");
    const level: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const toes: number = grounded(level, { x: 0, y: 5, z: 0 }, 0, 0);
    assert.ok(Number.isFinite(toes));
  });
});
