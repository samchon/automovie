import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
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
 * Measure the displayed lead-foot landing, reach and recovery of a lunge.
 *
 * Scenarios:
 * 1. At a 90 degree heading the lead foot advances along world +X. The rear
 *    ankle stays fixed and both commanded footprints are within leg reach.
 * 2. A named return leaves after a hold and restores both feet. Without it
 *    the stance holds to the end.
 * 3. A zero swing window refuses at its landing instant. A travel request
 *    beyond the span of the legs refuses at the requested distance.
 *
 */
export async function test_motions_authoring_step_lunge(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { yaw: 90 },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "wait", length: 0.25, fixed: true, event: false },
      { name: "leave", length: 0.5, fixed: true, event: false },
      { name: "land", length: 0.75, fixed: true, event: false },
      { name: "back", length: 0.25, fixed: true, event: false },
    ],
  });
  const travel: number = 0.25;
  const props = {
    phases,
    side: "left",
    travel,
    start: "leave",
    time: "land",
  } as const;
  const returning: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    context,
    {
      phases,
      base: AutoMovieMotionHumanStep.lunge(context, { ...props, back: "back" }),
      parts: [],
    },
  );
  const staying: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    context,
    {
      phases,
      base: AutoMovieMotionHumanStep.lunge(context, props),
      parts: [],
    },
  );
  const display = AutoMovieMotionHumanPosture.prepareDisplay(
    body,
    context.entry.pose,
  );
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, returning);
  const stay = AutoMovieMotionHumanEvaluator.prepareRead(body, staying);
  const bones = body.poseResolution.prepareBones([
    "leftUpperLeg",
    "leftLowerLeg",
    "leftFoot",
    "rightUpperLeg",
    "rightLowerLeg",
    "rightFoot",
  ]);
  const at = (t: number): IAutoMovieResolvedBones =>
    bones.map(display(read(t, [], undefined, context.entry.posture)));
  const leftIndex: number = AutoMovieEngineBoneIndex.leftFoot;
  const rightIndex: number = AutoMovieEngineBoneIndex.rightFoot;
  const entry: IAutoMovieResolvedBones = at(0);
  const left: IAutoMovieVector3 = entry[leftIndex]!.worldPosition;
  const right: IAutoMovieVector3 = entry[rightIndex]!.worldPosition;
  const wanted: IAutoMovieVector3 = { ...left, x: left.x + travel };
  const tolerance: number = AutoMovieEngineFilmTolerance.SITE;
  const hold: IAutoMovieResolvedBones = at(0.9);
  TestValidator.equals(
    "the two swing boundaries and recovered second are exact",
    returning.events,
    [
      { name: "leave", time: 0.25 },
      { name: "land", time: 0.75 },
      { name: "back", time: 1.5 },
    ],
  );
  TestValidator.predicate(
    "the leading ankle lands the requested metres along world +X and holds",
    vclose(at(0.75)[leftIndex]!.worldPosition, wanted, tolerance) &&
      vclose(hold[leftIndex]!.worldPosition, wanted, tolerance),
  );
  TestValidator.predicate(
    "the rear ankle holds through the entire lunge and the leading ankle returns",
    [0.5, 0.75, 1.25, 1.5].every((t): boolean =>
      vclose(at(t)[rightIndex]!.worldPosition, right, tolerance)) &&
      vclose(at(1.5)[leftIndex]!.worldPosition, left, tolerance),
  );
  const atEnd: IAutoMovieResolvedBones =
    bones.map(display(stay(1.625, [], undefined, context.entry.posture)));
  TestValidator.predicate("without recovery the landing holds to the end",
    vclose(atEnd[leftIndex]!.worldPosition, wanted, tolerance) &&
    vclose(atEnd[rightIndex]!.worldPosition, right, tolerance));

  const distance = AutoMovieEngineVector3.distance;
  for (const [upper, knee, foot, target] of [
    [
      AutoMovieEngineBoneIndex.leftUpperLeg,
      AutoMovieEngineBoneIndex.leftLowerLeg,
      leftIndex,
      wanted,
    ],
    [
      AutoMovieEngineBoneIndex.rightUpperLeg,
      AutoMovieEngineBoneIndex.rightLowerLeg,
      rightIndex,
      right,
    ],
  ] as const) {
    const reach: number = distance(entry[upper]!.worldPosition, entry[knee]!.worldPosition) +
      distance(entry[knee]!.worldPosition, entry[foot]!.worldPosition);
    TestValidator.predicate(
      "the hip can reach its commanded plant",
      distance(hold[upper]!.worldPosition, target) <= reach + tolerance,
    );
  }
  const pelvis = read(0.75, [], undefined, context.entry.posture).root;
  TestValidator.predicate(
    "the pelvis carries 55% of the foot's displacement",
    nclose(pelvis.x - context.entry.posture.root.x, 0.55 * travel, tolerance),
  );
  const instant = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanStep.lunge(context, { ...props, time: "leave" }),
  );
  TestValidator.equals(
    "an empty swing refuses",
    [instant?.kind, instant?.axis],
    ["parameter", "time"],
  );
  const beyond = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanStep.lunge(context, {
      ...props,
      travel: 3 * body.measure.stature,
    }),
  );
  TestValidator.equals(
    "an unreachable footprint refuses",
    [beyond?.kind, beyond?.axis],
    ["reach", "travel"],
  );
}
