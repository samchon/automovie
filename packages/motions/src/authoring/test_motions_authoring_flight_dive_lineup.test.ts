import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFlight,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pins the tail of a moving release and its splice into a hands-first entry.
 *
 * Scenarios:
 * 1. The authored pre-flight movement displaces the release from the entry pose.
 * 2. Dry shape changes keep the ballistic hip path and meet immersion on the
 *    same displayed limb positions and hip rate.
 * 3. A line-up at or after the water crossing is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the release, dry flight and fixed-shape seam.
 * @evidence contracts/development/testing.md#behavioral-verification The exported Flight commands build the dry and immersed parts and public playback reads their displayed pose.
 * @evidence contracts/development/testing.md#independent-expectations Authored velocity and gravitational acceleration independently predict the incoming hip trajectory, while rig FK observes the seam's wrists and ankles.
 */
export async function test_motions_authoring_flight_dive_lineup(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const height: number = 2.7;
  const water: number = 0;
  const context = motionActionContext(
    body,
    {},
    { at: { x: 0, y: height, z: 0 } },
  );
  const release: number = 0.32;
  const gravity: number = 8;
  const velocity: IAutoMovieVector3 = { x: 0.75, y: 1.65, z: 1.1 };
  const before = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "push", length: release, fixed: true, event: false },
      { name: "air", length: 1, fixed: true, event: false },
    ],
  });
  const origin: IAutoMovieVector3 = context.entry.posture.root;
  const lifted: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    origin,
    velocity,
    release,
  );
  const rotation = AutoMovieEngineQuaternion.identity();
  const launch = AutoMovieMotionHumanPose.root(context, {
    frame: "world",
    phases: before,
    keys: [
      { time: "start", root: { position: origin, rotation }, velocity },
      { time: "air", root: { position: lifted, rotation }, velocity },
    ],
  });
  const shape: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    pitch: 176,
    joints: {
      leftUpperArm: [173, 7, 0],
      rightUpperArm: [173, 7, 0],
      leftLowerArm: [13, 0, 0],
      rightLowerArm: [5, 0, 0],
    },
    limbs: {},
  };
  const { entry, prepareLineup } = AutoMovieMotionHumanFlight.prepareDive(
    AutoMovieMotionHumanAuthoring.over(context, [launch]),
    { support: { kind: "ground", height }, water, shape, release, gravity },
  );
  const line: number = entry.time - 0.15;
  const stop: number = entry.time + 0.8;
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "launch", length: release, fixed: true, event: false },
      { name: "gather", length: line - release, fixed: true, event: false },
      { name: "lined", length: 0.15, fixed: true, event: false },
      { name: "water", length: 0.8, fixed: true, event: false },
      { name: "stopped", length: 0.1, fixed: true, event: false },
    ],
  });
  const dry = prepareLineup({ phases, end: "lined" });
  const wet = entry.prepareImmersion({
    phases,
    start: "lined",
    stop: "stopped",
  });
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: launch,
    parts: [dry, wet],
  });
  const sample = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const bones = (t: number): IAutoMovieResolvedBones => body.poseResolution.resolveMap(
    display(sample(t, [], undefined, context.entry.posture)),
  );
  const hips = (t: number): IAutoMovieVector3 => bones(
    t,
  )[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const d: number = 0.0001;
  const hipStart: IAutoMovieVector3 = hips(release);
  const hipEnd: IAutoMovieVector3 = hips(line);
  const duration: number = line - release;
  TestValidator.predicate("release uses the displayed pre-flight translation and exits ballistically", (
    vclose(hipStart, AutoMovieEngineVector3.addScaled(hips(0), velocity, release), 0.00001) &&
    vclose(hipEnd, AutoMovieEngineVector3.add(hipStart, { x: velocity.x * duration, y: velocity.y * duration - gravity * duration ** 2 / 2, z: velocity.z * duration }), 0.00001) &&
    vclose(AutoMovieEngineVector3.scale(AutoMovieEngineVector3.subtract(hips(line + d), hips(line - d)), 0.5 / d), { ...velocity, y: velocity.y - gravity * duration }, 0.002)
  ));
  const previous: IAutoMovieResolvedBones = bones(line - d);
  const lined: IAutoMovieResolvedBones = bones(line);
  const wrist = AutoMovieEngineBoneIndex[entry.hand];
  TestValidator.predicate("the terminal shape and leading wrist are shared with immersion", (
    [AutoMovieEngineBoneIndex.leftFoot, AutoMovieEngineBoneIndex.rightFoot, AutoMovieEngineBoneIndex.leftHand, AutoMovieEngineBoneIndex.rightHand].every((bone): boolean =>
      vclose(previous[bone]!.worldPosition, lined[bone]!.worldPosition, 0.002)) &&
    lined[wrist]!.worldPosition.y > water &&
    nclose(bones(entry.time)[wrist]!.worldPosition.y, water, 0.00001) && nclose(phases.time("stopped"), stop, 1e-10)
  ));
  TestValidator.predicate(
    "a wet line-up is refused",
    captureRefusal(AutoMovieMotionHumanRefusal, () => prepareLineup({ phases, end: "stopped" })) !== undefined,
  );
}
