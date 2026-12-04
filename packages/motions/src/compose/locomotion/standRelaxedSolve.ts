import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieClampPose,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { readHumanBone } from "../../internal/body-kinematics/readHumanBone";
import { HUMAN_BONES_SHOULDERS } from "../../internal/body-kinematics/HUMAN_BONES_SHOULDERS";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import type {
  IHumanDigitColliderPlacement,
} from "../../posture/internal/IHumanDigitColliderPlacement";
import type {
  PlaceHumanDigitColliders,
} from "../../posture/internal/PlaceHumanDigitColliders";
import {
  prepareHumanDigitColliders,
} from "../../posture/internal/prepareHumanDigitColliders";
import { prepareHumanDigitHanging } from "../../posture/internal/prepareHumanDigitHanging";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { prepareTestHumanDigitPenetration } from "../../posture/internal/prepareTestHumanDigitPenetration";
import { STAND_ELBOW } from "./STAND_ELBOW";
import { prepareStandStance } from "../../internal/foot-support/prepareStandStance";

/*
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
  let lo: number = 0;
  let hi: number = range.max;
  if (
    parts === undefined
      ? penetrates(first.bones)
      : penetrates(first.bones, parts.placed)
  )
    while (hi - lo > AutoMovieEngineRomTolerance) {
      const mid: number = (lo + hi) / 2;
      if (sinks(mid)) lo = mid;
      else hi = mid;
    }
  else hi = lo;
  return hanging(hi);
}

/*
 * The relaxed arms' joints at a shoulder abduction: the hands' relaxed shape,
 * the abduction and the standing elbow.
 */
function prepareHanging(
  left: IJoints,
  right: IJoints,
): (abduction: number) => IJoints {
  return (abduction: number): IJoints => ({
    ...left,
    leftUpperArm: [0, abduction, 0],
    leftLowerArm: [STAND_ELBOW, 0, 0],
    ...right,
    rightUpperArm: [0, abduction, 0],
    rightLowerArm: [STAND_ELBOW, 0, 0],
  });
}

/*
 * The quiet stance with its arms hung at a shoulder abduction, resolved whole,
 * its digits put back to the stated shape, and its bones.
 */
function prepareHangingResolved(
  body: IAutoMovieMotionHumanBody,
  hanging: ReturnType<typeof prepareHanging>,
  standing: IAutoMovieMotionHumanPosture,
): (abduction: number) => IHangingResolved {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const digits: boolean[] = [];
  for (const { bone } of body.skeleton.bones)
    digits[AutoMovieEngineBoneIndex[bone]] = DIGIT.test(bone);
  return (abduction: number): IHangingResolved => {
    const joints: IJoints = hanging(abduction);
    const resolved: IAutoMoviePose = resolve({
      ...standing,
      joints: { ...joints, ...standing.joints },
    }).pose;
    const pose: IAutoMoviePose = {
      ...resolved,
      joints: resolved.joints.map(
        (j: IAutoMovieJointPose): IAutoMovieJointPose => {
          const a: readonly [number, number, number] | undefined =
            joints[j.bone];
          return a === undefined || !digits[AutoMovieEngineBoneIndex[j.bone]]
            ? j
            : { bone: j.bone, flexion: a[0], abduction: a[1], twist: a[2] };
        },
      ),
    };
    return { pose, bones: bonesOf(pose) };
  };
}

/*
 * The first candidate split into the bones the upper arms carry and the rest:
 * the rest's colliders placed once, the carried ones' placement, and the
 * digits' hanging clearance.
 */
function prepareHangingParts(
  body: IAutoMovieMotionHumanBody,
  digits: ReturnType<typeof prepareHumanDigitColliders>,
): (bones: IAutoMovieResolvedBones) => IHangingParts {
  const carried: readonly AutoMovieHumanoidBone[] = below(body, [
    "leftUpperArm",
    "rightUpperArm",
  ]);
  const placeCarried: PlaceHumanDigitColliders = digits(carried);
  const placeStill: PlaceHumanDigitColliders = digits(
    [...body.colliders.bones].filter(
      (bone: AutoMovieHumanoidBone): boolean => !carried.includes(bone),
    ),
  );
  const left: readonly AutoMovieHumanoidBone[] = below(body, ["leftUpperArm"]);
  const right: readonly AutoMovieHumanoidBone[] = below(body, [
    "rightUpperArm",
  ]);
  const clearanceOf: ReturnType<typeof prepareHumanDigitHanging> =
    prepareHumanDigitHanging(body, left, right);
  return (bones: IAutoMovieResolvedBones): IHangingParts => {
    const still: readonly IHumanDigitColliderPlacement[] = placeStill(bones);
    const placed: IHumanDigitColliderPlacement[] = [
      ...still,
      ...placeCarried(bones),
    ];
    return {
      carried,
      still,
      placeCarried,
      placed,
      clearance: clearanceOf(bones, placed),
    };
  };
}

/*
 * The given bones and every bone the rig hangs below them.
 */
function below(
  body: IAutoMovieMotionHumanBody,
  roots: readonly AutoMovieHumanoidBone[],
): readonly AutoMovieHumanoidBone[] {
  const out: AutoMovieHumanoidBone[] = [];
  for (const bone of body.skeleton.bones)
    for (
      let at: AutoMovieHumanoidBone | null | undefined = bone.bone;
      at !== null && at !== undefined;
      at = readHumanBone(body, at)?.parent
    )
      if (roots.includes(at)) {
        out.push(bone.bone);
        break;
      }
  return out;
}

/*
 * A digit's bone.
 */
const DIGIT: RegExp = /(Thumb|Index|Middle|Ring|Little)/;

/*
 * Clinical angles by bone, degrees.
 */
type IJoints = Partial<
  Record<AutoMovieHumanoidBone, readonly [number, number, number]>
>;

/*
 * A hanging candidate's shaped pose and its bones.
 */
interface IHangingResolved {
  pose: IAutoMoviePose;
  bones: IAutoMovieResolvedBones;
}

/*
 * The first candidate's carried and still parts.
 */
interface IHangingParts {
  /*
   * The upper arms and every bone below them.
   */
  carried: readonly AutoMovieHumanoidBone[];

  /*
   * The colliders the upper arms do not carry, placed once.
   */
  still: readonly IHumanDigitColliderPlacement[];
  placeCarried: PlaceHumanDigitColliders;

  /*
   * Every collider of the first candidate.
   */
  placed: IHumanDigitColliderPlacement[];
  clearance:
    | ((shoulders: IAutoMovieResolvedBones) => boolean | undefined)
    | undefined;
}
