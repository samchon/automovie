import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanApparatus,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pin the fixed apparatus swing to its entered grip and action clock.
 *
 * Scenarios:
 *
 * 1. An entered horizontal grip carries a swing with ordered bottom cues,
 *    a retained hanging base and a cut that keeps the grip.
 * 2. The displayed hand remains at the staged site. Out-of-order samples
 *    replay, and a different seed and tempo keep the timed cues.
 * 3. A zero window, zero amplitude, standing entry and absent support refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the support, clock, replay and adjacent refusal scenarios.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares and samples the public apparatus template on a fixed in-memory grip.
 * @evidence contracts/development/testing.md#independent-expectations The authored clock and fixture site give the timing and contact expectations.
 */
export async function test_motions_exercise_apparatus_swing_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing = motionActionContext(body, {});
  const display = motionActionContext.prepareDisplay(body);
  const palm = body.surfaces.regions.palmLeft;
  const point = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    palm,
  );
  const raised: IAutoMovieMotionHumanPosture = {
    ...standing.entry.posture,
    root: { x: 0, y: 2, z: 0 },
    joints: { ...standing.entry.posture.joints, leftUpperArm: [155, 0, 0] },
    limbs: {},
  };
  const bones: IAutoMovieResolvedBones = display(raised).bones;
  const palmSlot: number = AutoMovieEngineBoneIndex[palm.bone];
  const mark: IAutoMovieVector3 = point(bones[palmSlot]!);
  const center: IAutoMovieVector3 =
    AutoMovieEngineKinematics.prepareAutoMovieMassModel(body.massModel).pose(
      bones,
    ).centre;
  const opening: number =
    Math.atan2(mark.z - center.z, mark.y - center.y) / AutoMovieEngineQuaternion.DEG2RAD;
  const amplitude: number = 20;
  const pitch: number = amplitude - opening;
  const orient = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 1,
    y: 0,
    z: 0,
  });
  const root: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    mark,
    AutoMovieEngineQuaternion.rotateVector(
      orient(pitch),
      AutoMovieEngineVector3.subtract(raised.root, mark),
    ),
  );
  const params: AutoMovieMotionHumanApparatus.ISwing = {
    amplitude,
    seconds: 3,
    grips: [
      { side: "left", target: { type: "site", entity: "bar", site: "grip" } },
    ],
  };
  const options: motionActionContext.IOptions = {
    posture: { ...raised, root, pitch },
    base: { kind: "hanging" },
    props: [
      {
        subject: "bar",
        frame: { position: mark, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        points: {
          grip: { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
        },
        fixed: true,
      },
    ],
    supports: [
      {
        part: "leftHand",
        kind: "grip",
        support: { kind: "prop", subject: "bar", point: "grip" },
      },
    ],
  };
  let secondsReads: number = 0;
  const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.ISwing> =
    motionActionContext(
      body,
      {
        ...params,
        get seconds(): number {
          ++secondsReads;
          return params.seconds;
        },
      },
      options,
    );
  const plan: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanApparatus.swing(
    context,
  );
  const replay: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanApparatus.swing(
    motionActionContext(body, params, {
      ...options,
      seed: "another",
      offset: 5,
      tempo: 2,
    }),
  );
  const bottom: number = plan.events.find(({ name }) => name === "bottom1")?.time ?? -1;
  const second: number = plan.events.find(({ name }) => name === "bottom2")?.time ?? -1;
  TestValidator.predicate(
    "the fixed clock includes two ordered bottom crossings and no release",
    nclose(plan.end, 3) && nclose(replay.end, 3) &&
      0 < bottom && bottom < second && second < plan.end &&
      !plan.events.some(({ name }) => name === "release") &&
      plan.events.length === replay.events.length &&
      plan.events.every(({ name, time }, index) =>
        name === replay.events[index]!.name && nclose(time, replay.events[index]!.time),
      ),
  );
  TestValidator.equals(
    "the terminal base remains hanging",
    plan.ends?.kind,
    "hanging",
  );
  TestValidator.equals(
    "the terminal cut keeps the grip",
    plan.interrupts.any?.[0]?.keep,
    ["grip"],
  );
  TestValidator.predicate(
    "the left grip carries the complete window",
    plan.contacts.some(({ kind, part, support, start, end }) =>
      kind === "grip" && part === "leftHand" && support.kind === "prop" &&
        support.subject === "bar" && support.point === "grip" &&
        nclose(start, 0) && nclose(end, 1),
    ),
  );
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const first: IAutoMovieMotionHumanPosture = read(
    bottom,
    [],
    undefined,
    entry,
  );
  const later: IAutoMovieMotionHumanPosture = read(
    (bottom + second) / 2,
    [],
    undefined,
    entry,
  );
  const repeated: IAutoMovieMotionHumanPosture = read(
    bottom,
    [],
    undefined,
    entry,
  );
  const held = (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    point(display(posture).bones[palmSlot]!);
  const tolerance: number = AutoMovieEngineFilmTolerance.SITE;
  TestValidator.predicate(
    "the displayed palm stays at the fixture at and between crossings",
    [first, later, repeated].every((pose) =>
      AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(held(pose), mark)) <= tolerance,
    ),
  );
  const hip = (pose: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    display(pose).bones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  TestValidator.predicate(
    "the displayed swing moves the hips and replays at a crossing",
    !vclose(hip(first), hip(later), tolerance) && vclose(hip(first), hip(repeated)),
  );
  TestValidator.equals(
    "the live read does not prepare the clock again",
    secondsReads,
    1,
  );

  for (const [trial, kind, axis] of [
    [
      motionActionContext(body, { ...params, seconds: 0 }, options),
      "parameter",
      "phases",
    ],
    [
      motionActionContext(body, { ...params, amplitude: 0 }, options),
      "parameter",
      "amplitude",
    ],
    [motionActionContext(body, params), "base", "base"],
    [
      motionActionContext(body, params, { ...options, supports: [] }),
      "reach",
      "holds",
    ],
  ] as const) {
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () => AutoMovieMotionHumanApparatus.swing(trial),
    );
    TestValidator.equals(
      `${axis} refusal`,
      [refusal?.kind, refusal?.axis],
      [kind, axis],
    );
  }
}
