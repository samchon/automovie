import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareSight } from "./prepareSight";

describe("prepareSight", () => {
  test("puts the eyes' point midway between the two eyes, above the holding shoulder", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const posture: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
    for (const side of ["left", "right"] as const) {
      const { bones, eyes } = prepareSight({ body }, side)(posture);
      const left = bones[AutoMovieEngineBoneIndex.leftEye]!.worldPosition;
      const right = bones[AutoMovieEngineBoneIndex.rightEye]!.worldPosition;
      const apart: number = AutoMovieEngineVector3.distance(left, right);
      assert.ok(apart > 0.03 && apart < 0.1, `${apart}`);
      assert.ok(Math.abs(AutoMovieEngineVector3.distance(eyes, left) - apart / 2) < 1e-12);
      assert.ok(Math.abs(AutoMovieEngineVector3.distance(eyes, right) - apart / 2) < 1e-12);
      const shoulder = bones[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition;
      assert.ok(eyes.y > shoulder.y, side);
    }
  });

  test("moves the eyes' point with the body's root", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const posture: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
    const sight = prepareSight({ body }, "right");
    const shift = { x: 1.5, y: -0.25, z: -3 };
    const here = sight(posture).eyes;
    const there = sight({ ...posture, root: AutoMovieEngineVector3.add(posture.root, shift) }).eyes;
    const moved = AutoMovieEngineVector3.subtract(there, here);
    assert.ok(AutoMovieEngineVector3.distance(moved, shift) < 1e-12);
  });
});
