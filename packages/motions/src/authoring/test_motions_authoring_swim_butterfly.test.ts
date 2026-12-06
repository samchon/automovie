import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * One surface butterfly cycle at the measured V50 cadence.
 *
 * Scenarios:
 *
 * 1. Prepare at a declared water height. Read the eight arm and kick phase
 *    cues at the V50 means in Chollet et al. (2006), Tables 1 to 3.
 * 2. At each cue, check SWUM pelvis pitch, the water-relative hip pin and
 *    bilateral geometry. Each downbeat lowers both feet. The closing cue
 *    returns the hands to their entry positions.
 * 3. The next representable tempo above 1 is refused by measure and prepare.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the published timing case, bilateral geometry, water plane and tempo boundary.
 * @evidence contracts/development/testing.md#behavioral-verification Times and prepares through Base, samples through the evaluator and reads the clamped bones.
 * @evidence contracts/development/testing.md#independent-expectations Computes seconds from the published V50 cadence and arm-to-leg offsets. Derives pitch from the SWUM pelvis angles and hip height from the declared water plane and half the chest depth. Checks reflection, downward kicks and the closing seam on resolved bones.
 */
export async function test_motions_authoring_swim_butterfly(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const water: number = 0.8;
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: {
        root: { x: 0, y: water, z: 0 },
        yaw: 0,
        pitch: 90,
        roll: 0,
        joints: body.relaxed,
        limbs: {},
      },
      base: { kind: "immersed" },
      supports: [],
    },
  );
  const stroke: IAutoMovieMotionHumanBase.IMeasureSwim = {
    stroke: "butterfly",
    water,
    cycles: 1,
  };
  const seconds: number = 60 / 53.3;
  const measured: IAutoMovieMotionHumanBase.ISwimMeasure =
    AutoMovieMotionHumanBase.measureSwim(context, stroke);
  TestValidator.predicate(
    "the measured V50 cycle",
    measured.success &&
      measured.cycles === 1 &&
      nclose(measured.duration, seconds, 1e-12),
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "swimming", length: seconds, fixed: true },
        // Keep the enclosing track active at the stroke's exact closing cue.
        { name: "settled", length: seconds, fixed: true },
      ],
    });
  const request: IAutoMovieMotionHumanBase.ISwim<string> = {
    ...stroke,
    phases,
    start: "swimming",
    end: "settled",
  };
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.swim(context, request);
  const motion: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAuthoring.prepare(context, { phases, base, parts: [] });
  TestValidator.predicate(
    "an immersed cycle carries no solid contacts",
    base.ends?.kind === "immersed" && motion.contacts.length === 0,
  );

  // Chollet's phase shares and the sagittal hip offsets in SWUM
  // butterfly/joint_motion.dat (segment 8, axis 2).
  const cues = [
    ["armEntry1", 0, 0],
    ["kickDown1_1", 0.01, 0],
    ["kickUp1_1", 0.263 - 0.081, 0],
    ["armPull1", 0.263, 0],
    ["kickDown2_1", 0.263 + 0.244 - 0.029, 0],
    ["armPush1", 0.263 + 0.244, 0],
    ["kickUp2_1", 0.263 + 0.244 + 0.221 - 0.024, -15],
    ["armRecovery1", 0.263 + 0.244 + 0.221, -8],
    ["relax", 1, 0],
  ] as const;
  TestValidator.equals(
    "named phase order",
    base.events.map(({ name }) => name),
    ["stroke1", ...cues.map(([name]) => name)],
  );
  TestValidator.predicate(
    "the first stroke opens at zero",
    base.events[0]!.time === 0,
  );

  const poseAt: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const frames: IAutoMovieSkeletonPoseResolution.IBoneDemand =
    body.poseResolution.prepareBones([
      "leftUpperLeg",
      "rightUpperLeg",
      "leftFoot",
      "rightFoot",
      "leftHand",
      "rightHand",
    ]);
  const hipHeight: number = water - body.measure.chestDepth / 2;
  const bilateral = [
    ["leftHand", "rightHand"],
    ["leftFoot", "rightFoot"],
  ] as const;
  const samples: IAutoMovieResolvedBones[] = [];
  for (const [index, [name, share, pitchOffset]] of cues.entries()) {
    const time: number = share * seconds;
    TestValidator.predicate(
      `${name} matches the V50 phase second`,
      nclose(base.events[index + 1]!.time, time, 1e-12),
    );
    const posture: IAutoMovieMotionHumanPosture = poseAt(time, []);
    TestValidator.predicate(
      `${name} uses the retimed SWUM pelvis pitch`,
      nclose(posture.pitch, 90 + pitchOffset, 1e-9),
    );
    const bones: IAutoMovieResolvedBones = frames.map(display(posture));
    samples.push(bones);
    const leftHip: IAutoMovieVector3 = point(bones, "leftUpperLeg");
    const rightHip: IAutoMovieVector3 = point(bones, "rightUpperLeg");
    TestValidator.predicate(
      `${name} pins the hips at the declared water-relative depth`,
      nclose((leftHip.y + rightHip.y) / 2, hipHeight, 1e-6),
    );
    for (const [left, right] of bilateral) {
      const a: IAutoMovieVector3 = point(bones, left);
      const b: IAutoMovieVector3 = point(bones, right);
      TestValidator.predicate(
        `${name} mirrors ${left} and ${right}`,
        nclose(a.x, -b.x, 1e-5) &&
          nclose(a.y, b.y, 1e-5) &&
          nclose(a.z, b.z, 1e-5),
      );
    }
  }
  for (const side of ["leftFoot", "rightFoot"] as const)
    TestValidator.predicate(
      `both downbeats lower ${side}`,
      point(samples[1]!, side).y > point(samples[2]!, side).y &&
        point(samples[4]!, side).y > point(samples[6]!, side).y,
    );
  for (const hand of ["leftHand", "rightHand"] as const) {
    const entry: IAutoMovieVector3 = point(samples[0]!, hand);
    const end: IAutoMovieVector3 = point(samples[samples.length - 1]!, hand);
    TestValidator.predicate(
      `${hand} passes backward through pull and push before returning`,
      entry.z > point(samples[3]!, hand).z &&
        point(samples[3]!, hand).z > point(samples[5]!, hand).z &&
        nclose(entry.x, end.x, 1e-6) &&
        nclose(entry.y, end.y, 1e-6) &&
        nclose(entry.z, end.z, 1e-6),
    );
  }

  const adjacent: IAutoMovieMotionHumanActionContext = {
    ...context,
    tempo: 1 + Number.EPSILON,
  };
  const failure: IAutoMovieMotionHumanBase.ISwimMeasure =
    AutoMovieMotionHumanBase.measureSwim(adjacent, stroke);
  TestValidator.predicate(
    "the adjacent tempo is outside the measured support",
    !failure.success &&
      failure.kind === "parameter" &&
      failure.axis === "tempo" &&
      failure.feasible?.kind === "range" &&
      failure.feasible.minimum === 1 &&
      failure.feasible.maximum === 1,
  );
  try {
    AutoMovieMotionHumanBase.swim(adjacent, request);
    TestValidator.predicate("swim refuses the adjacent tempo", false);
  } catch (error) {
    TestValidator.predicate(
      "swim raises the same tempo refusal",
      error instanceof AutoMovieMotionHumanRefusal && error.axis === "tempo",
    );
  }
}

/** Read a resolved bone's world position by its canonical index. */
function point(
  bones: IAutoMovieResolvedBones,
  bone: AutoMovieHumanoidBone,
): IAutoMovieVector3 {
  return bones[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
}
