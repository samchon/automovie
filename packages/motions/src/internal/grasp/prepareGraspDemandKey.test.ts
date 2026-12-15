import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePoint } from "../hand-placement/human-hand/preparePoint";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareGraspDemandKey } from "./prepareGraspDemandKey";

test("a frozen bearing rejects axial spin even when both tool points match", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { posture } = motionActionContext(body, {}).entry;
  const bones: IAutoMovieResolvedBones = motionActionContext.prepareDisplay(body)(posture).bones;
  const axis: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const point: IAutoMovieVector3 = preparePoint(body, "right", "grip")(bones);
  const key: ReturnType<typeof prepareGraspDemandKey> = prepareGraspDemandKey(body, "right");
  const bound: number = AutoMovieCoreFilmTolerance.SITE;
  const limit: number = AutoMovieCoreFilmTolerance.SITE_ATTITUDE;
  function miss(degrees: number, fixed: boolean): number {
    const candidate: IAutoMovieMotionHumanGrasp.IKey = key({
      posture,
      tool: {
        side: "right", tip: { x: 0, y: 0.1, z: 0 }, axis,
        edge: { x: 0, y: 0, z: 1 }, rolls: false, length: 0.1, span: null,
      },
      frame: {
        point,
        rotation: AutoMovieCoreQuaternion.multiply(
          bones[AutoMovieCoreBoneIndex.rightHand]!.worldRotation,
          AutoMovieCoreQuaternion.prepareAxisAngle(axis)(degrees),
        ),
      },
      back: 0,
      bound,
      ...(fixed ? { attitude: limit } : {}),
    });
    return candidate.judge!(bones);
  }
  assert.ok(miss(limit + 1, false) <= bound);
  assert.ok(miss(limit - 1, true) <= bound);
  assert.ok(miss(limit + 1, true) > bound);
});
