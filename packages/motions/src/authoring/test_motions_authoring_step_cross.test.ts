import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStep,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Measure the displayed landing and floor plants of a cross-behind step.
 *
 * Scenarios:
 * 1. The right foot clears the floor and lands the requested distance to the
 *    left of the left ankle, its toe behind the left heel.
 * 2. The left footprint holds through the swing. Both hold after landing.
 * 3. A zero cross and a zero swing window refuse on their own inputs.
 *
 */
export async function test_motions_authoring_step_cross(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "move", length: 0.7, fixed: true, event: false },
      { name: "land", length: 0.4, fixed: true, event: false },
    ],
  });
  const by: number = 0.02;
  const props = { phases, side: "right", time: "land", by } as const;
  const step: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanStep.cross(context, props);
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: step,
    parts: [],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(
    body,
    context.entry.pose,
  );
  const heel: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.sockets.heelLeft;
  const toe: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.sockets.toeRight;
  const leftHeel = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    heel,
  );
  const rightToe = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    toe,
  );
  const bones = body.poseResolution.prepareBones([
    "leftFoot",
    "rightFoot",
    heel.bone,
    toe.bone,
  ]);
  const at = (t: number): IAutoMovieResolvedBones =>
    bones.map(display(read(t, [], undefined, context.entry.posture)));
  const entry: IAutoMovieResolvedBones = at(0);
  const swing: IAutoMovieResolvedBones = at(0.53);
  const land: IAutoMovieResolvedBones = at(0.7);
  const held: IAutoMovieResolvedBones = at(1);
  const left: IAutoMovieVector3 = land[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition;
  const right: IAutoMovieVector3 = land[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition;
  const tolerance: number = AutoMovieEngineFilmTolerance.SITE;

  TestValidator.equals(
    "one landing event at the authored second",
    motion.events,
    [{ name: "land", time: 0.7 }],
  );
  TestValidator.predicate(
    "the crossed ankle clears the supporting ankle's line by the requested metres",
    nclose(right.x - left.x, by, tolerance),
  );
  TestValidator.predicate(
    "the crossed toe lifts, then lands behind the supporting heel at floor height",
    rightToe(swing[AutoMovieEngineBoneIndex[toe.bone]]!).y >
      rightToe(entry[AutoMovieEngineBoneIndex[toe.bone]]!).y + tolerance &&
    rightToe(land[AutoMovieEngineBoneIndex[toe.bone]]!).z <
      leftHeel(land[AutoMovieEngineBoneIndex[heel.bone]]!).z - tolerance &&
    nclose(
      rightToe(land[AutoMovieEngineBoneIndex[toe.bone]]!).y,
      rightToe(entry[AutoMovieEngineBoneIndex[toe.bone]]!).y,
      tolerance,
    ),
  );
  TestValidator.predicate(
    "the support holds through the swing and both ankles hold after landing",
    vclose(left, entry[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition, tolerance) &&
    vclose(left, swing[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition, tolerance) &&
    vclose(left, held[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition, tolerance) &&
    vclose(right, held[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition, tolerance),
  );
  TestValidator.predicate(
    "the stepping foot has a ground plant starting at landing",
    motion.contacts.some(({ part, kind, start, end, support }): boolean =>
      part === "rightFoot" && kind === "plant" && support.kind === "ground" &&
      nclose(start * phases.end, 0.7, 1e-12) && end === 1),
  );
  const zero = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanStep.cross(context, { ...props, by: 0 }),
  );
  const immediate = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanStep.cross(context, { ...props, time: "start" }),
  );
  TestValidator.equals(
    "zero distance and window refuse",
    [zero?.kind, zero?.axis, immediate?.kind, immediate?.axis],
    ["parameter", "by", "parameter", "time"],
  );
}
