import { nclose } from "@automovie/config";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePoint } from "../hand-placement/human-hand/preparePoint";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareGraspDemandFrames } from "./prepareGraspDemandFrames";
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

  // Binding the same tool once leaves only the frame live. A translation
  // moves both working points by exactly the same distance.
  let reads: number = 0;
  const bind: ReturnType<typeof prepareGraspDemandFrames> =
    prepareGraspDemandFrames(body, "right");
  const frame: ReturnType<typeof bind> = bind({
    posture,
    tool: {
      side: "right",
      get tip(): IAutoMovieVector3 {
        ++reads;
        return { x: 0, y: 0.1, z: 0 };
      },
      axis, edge: { x: 0, y: 0, z: 1 }, rolls: false, length: 0.1, span: null,
    },
    back: 0,
    bound,
  }, bones[AutoMovieCoreBoneIndex.rightLowerArm]!.worldPosition);
  const setup: number = reads;
  assert.ok(setup > 0);
  const hand: IAutoMovieResolvedBone = bones[AutoMovieCoreBoneIndex.rightHand]!;
  const here: IAutoMovieMotionHumanGrasp.IKey = frame({
    point, rotation: hand.worldRotation,
  });
  const shifted: IAutoMovieMotionHumanGrasp.IKey = frame({
    point: { ...point, x: point.x + 0.01 },
    rotation: hand.worldRotation,
  });
  // The subtraction of translated world points rounds at metre scale.
  assert.ok(nclose(shifted.judge!(bones), 0.01, 1e-12));
  assert.ok(nclose(here.judge!(bones), 0, 1e-12));
  assert.notEqual(here.goal!.contact, shifted.goal!.contact);
  assert.equal(reads, setup);
});
