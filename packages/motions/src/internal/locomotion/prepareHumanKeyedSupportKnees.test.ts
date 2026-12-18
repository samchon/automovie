import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import type { IPrepareHumanKeyedSupportGoal as IGoal } from "./IPrepareHumanKeyedSupportGoal";
import { prepareHumanKeyedSupportKnees } from "./prepareHumanKeyedSupportKnees";

test("seat bones held lower than the straight legs reach bend each planted knee to the legs' closed form", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"),
    {},
  );
  const { body } = context;
  const resolve = prepareResolveHumanPosture(body);
  const frames = preparePoseBones(body);
  const seed: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    limbs: {},
    joints: {},
  };
  const bones: IAutoMovieResolvedBones = frames(resolve(seed).pose);
  const at = (bone: keyof typeof AutoMovieCoreBoneIndex): IAutoMovieVector3 =>
    bones[AutoMovieCoreBoneIndex[bone]]!.worldPosition;
  const goal = (bone: "hips" | "leftFoot" | "rightFoot", position: IAutoMovieVector3): IGoal => ({
    contact: { frame: { bone, point: { x: 0, y: 0, z: 0 } } } as unknown as IGoal["contact"],
    frame: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  // The hips lowered 0.3 m over feet that stay where they stand.
  const drop: number = 0.3;
  const goals: IGoal[] = [
    goal("hips", AutoMovieCoreVector3.add(at("hips"), { x: 0, y: -drop, z: 0 })),
    goal("leftFoot", at("leftFoot")),
    goal("rightFoot", at("rightFoot")),
  ];
  const bent: IAutoMovieMotionHumanPosture = prepareHumanKeyedSupportKnees(resolve, frames)(seed, goals);
  for (const side of ["left", "right"] as const) {
    const hip: IAutoMovieVector3 = at(`${side}UpperLeg`);
    const knee: IAutoMovieVector3 = at(`${side}LowerLeg`);
    const ankle: IAutoMovieVector3 = at(`${side}Foot`);
    const thigh: number = AutoMovieCoreVector3.distance(hip, knee);
    const shank: number = AutoMovieCoreVector3.distance(knee, ankle);
    const reach: number = AutoMovieCoreVector3.distance(
      AutoMovieCoreVector3.add(hip, { x: 0, y: -drop, z: 0 }),
      ankle,
    );
    const expected: number = (Math.acos(
      (reach * reach - thigh * thigh - shank * shank) / (2 * thigh * shank),
    ) * 180) / Math.PI;
    const flexion: number = bent.joints[`${side}LowerLeg`]![0];
    assert.ok(expected > 30, `${side}: ${expected}`);
    assert.ok(Math.abs(flexion - expected) < 1e-9, `${side}: ${flexion} vs ${expected}`);
    // The bent leg spans the asked reach.
    const placed: IAutoMovieResolvedBones = frames(resolve(bent).pose);
    const span: number = AutoMovieCoreVector3.distance(
      placed[AutoMovieCoreBoneIndex[`${side}UpperLeg`]]!.worldPosition,
      placed[AutoMovieCoreBoneIndex[`${side}Foot`]]!.worldPosition,
    );
    assert.ok(Math.abs(span - reach) < 1e-6, `${side}: ${span} vs ${reach}`);
  }
  // With no contact holding the hips, the seed is left alone.
  assert.equal(prepareHumanKeyedSupportKnees(resolve, frames)(seed, goals.slice(1)), seed);
});
