import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import type {
  IAutoMovieAngleRange,
  IAutoMovieClampPose,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { readHumanBone } from "./readHumanBone";
import { HUMAN_BONES_SHOULDERS } from "./HUMAN_BONES_SHOULDERS";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import {
  prepareHumanDigitColliders,
} from "../hand-kinematics/prepareHumanDigitColliders";
import { preparePoseBones } from "./preparePoseBones";
import { prepareTestHumanDigitPenetration } from "../hand-kinematics/prepareTestHumanDigitPenetration";
import { prepareStandStance } from "../foot-support/prepareStandStance";
import { prepareHanging } from "./stand-relaxed-solve/prepareHanging";
import {
  prepareHangingResolved,
} from "./stand-relaxed-solve/prepareHangingResolved";
import type { IHangingResolved } from "./stand-relaxed-solve/IHangingResolved";
import type { IHangingParts } from "./stand-relaxed-solve/IHangingParts";
import { prepareHangingParts } from "./stand-relaxed-solve/prepareHangingParts";

/**
 * Solve the relaxed hanging arms. The elbow stays at the standing law's
 * `StandData.ELBOW` and the digits in the relaxed shape; wider bodies need wider
 * hanging arms. The depth is measured before any digit clearing changes that
 * shape. Bisection ends at the engine's joint-angle resolution. The body's
 * record reads it once, on its first use
 * (`AutoMovieMotionHumanBody.create`).
 * Parameter body: The body.
 * Returns: The two arms' and hands' clinical angles.
 * When the shoulder has no abduction range.
 */
export function standRelaxedSolve(
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanBody["relaxed"] {
  const standing: IAutoMovieMotionHumanPosture = prepareStandStance(body)(
    { x: 0, y: 0, z: 0 },
    0,
    {},
  );
  const digitColliders: ReturnType<typeof prepareHumanDigitColliders> =
    prepareHumanDigitColliders(body);
  const penetrates: ReturnType<typeof prepareTestHumanDigitPenetration> =
    prepareTestHumanDigitPenetration(body, digitColliders());
  const hanging: ReturnType<typeof prepareHanging> = prepareHanging(
    HumanHandShape("left", "relaxed"),
    HumanHandShape("right", "relaxed"),
  );
  const resolved: ReturnType<typeof prepareHangingResolved> =
    prepareHangingResolved(body, hanging, standing);
  const range: IAutoMovieAngleRange | null | undefined =
    AutoMovieEngineKinematics.getConstraint(
      "leftUpperArm",
      readHumanBone(body, "leftUpperArm")?.constraint ?? null,
    )?.abduction;
  if (range === null || range === undefined)
    throw new Error("The shoulder has no abduction range to hang the arm in");

  // The stance is resolved once. A candidate differs from it in the two
  // upper arms' direct angles alone: assembly clamps each direct joint on
  // its own, the stance's leg fits read no arm, and it asks no arm or digit
  // goal, so the pose of another candidate is the first one's with those two
  // records clamped anew. The bones an upper arm carries are then the only
  // frames and colliders that move; the rest of the body is placed once.
  // Only a stance that leaves the arms to their direct angles is one pose
  // with two records varying; any other keeps the whole resolve a candidate.
  const clampJoint: IAutoMovieClampPose.IJoints = body.projection.joints;
  const first: IHangingResolved = resolved(0);
  const parts: IHangingParts | undefined =
    clampJoint !== undefined &&
    standing.digits === undefined &&
    standing.limbs.leftArm === undefined &&
    standing.limbs.rightArm === undefined &&
    standing.joints.leftUpperArm === undefined &&
    standing.joints.rightUpperArm === undefined
      ? prepareHangingParts(body, digitColliders)(first.bones)
      : undefined;

  // The upper arms' places among the first candidate's joints.
  const shoulders: readonly ("leftUpperArm" | "rightUpperArm" | undefined)[] =
    first.pose.joints.map(({ bone }: IAutoMovieJointPose) =>
      bone === "leftUpperArm" || bone === "rightUpperArm" ? bone : undefined,
    );
  const shouldersOf: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    HUMAN_BONES_SHOULDERS,
  );
  const carriedOf: ReturnType<typeof preparePoseBones> | undefined =
    parts === undefined ? undefined : preparePoseBones(body, parts.carried);

  // Read the stated shape before the posture resolver's digit clearing.
  function sinks(abduction: number): boolean {
    if (parts === undefined || carriedOf === undefined)
      return penetrates(resolved(abduction).bones);
    const turned: IAutoMoviePose = {
      ...first.pose,
      joints: first.pose.joints.map(
        (j: IAutoMovieJointPose, place: number): IAutoMovieJointPose => {
          const bone: "leftUpperArm" | "rightUpperArm" | undefined =
            shoulders[place];
          return bone === undefined
            ? j
            : clampJoint!({ bone, flexion: 0, abduction, twist: 0 });
        },
      ),
    };
    if (parts.clearance !== undefined) {
      const status: boolean | undefined = parts.clearance(shouldersOf(turned));
      if (status !== undefined) return status;
    }
    const moved: IAutoMovieResolvedBones = carriedOf(turned);
    return penetrates(moved, [...parts.still, ...parts.placeCarried(moved)]);
  }
  return hanging(
    (
      parts === undefined
        ? penetrates(first.bones)
        : penetrates(first.bones, parts.placed)
    )
      ? AutoMovieEngineMath.bracketedBisection(
          sinks,
          0,
          range.max,
          AutoMovieEngineRomTolerance,
        )
      : 0,
  );
}
