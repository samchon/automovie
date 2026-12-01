import {
  AutoMovieEngineKinematics,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMoviePoseResolution,
  IAutoMovieClampPose,
} from "@automovie/interface";

import { readHumanBone } from "../../body/internal/readHumanBone";
import { prepareHumanDigitHanging } from "../../posture/internal/prepareHumanDigitHanging";
import { testHumanDigitPenetration } from "../../posture/internal/testHumanDigitPenetration";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { standStance } from "./standStance";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";
import { humanColliderBones } from "../../posture/internal/humanColliderBones";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import { HUMAN_BONES_SHOULDERS } from "../../posture/internal/HUMAN_BONES_SHOULDERS";
import type { IHumanColliderPlacementPlaced } from "../../posture/internal/IHumanColliderPlacementPlaced";
import { STAND_ELBOW } from "./STAND_ELBOW";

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
  const resolve: IHangingResolve = {
    body,
    fingers: {
      left: HumanHandShape("left", "relaxed"),
      right: HumanHandShape("right", "relaxed"),
    },
    standing: standStance(body, { x: 0, y: 0, z: 0 }, 0, {}),
    prepared: prepareHumanPoseResolution(),
  };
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
  const standing: IAutoMovieMotionHumanPosture = resolve.standing;
  const clampJoint: IAutoMovieClampPose.IJoints = body.projection.joints;
  const first: IHangingResolved = hangingResolved(resolve, 0);
  const parts: IHangingParts | undefined =
    clampJoint !== undefined &&
    standing.digits === undefined &&
    standing.limbs.leftArm === undefined &&
    standing.limbs.rightArm === undefined &&
    standing.joints.leftUpperArm === undefined &&
    standing.joints.rightUpperArm === undefined
      ? hangingParts(body, first.bones)
      : undefined;

  // Read the stated shape before the posture resolver's digit clearing.
  function sinks(abduction: number): boolean {
    if (parts === undefined)
      return testHumanDigitPenetration(
        body,
        hangingResolved(resolve, abduction).bones,
      );
    const turned: IAutoMoviePose = {
      ...first.pose,
      joints: first.pose.joints.map(
        (j: IAutoMovieJointPose): IAutoMovieJointPose =>
          j.bone === "leftUpperArm" || j.bone === "rightUpperArm"
            ? clampJoint!({ bone: j.bone, flexion: 0, abduction, twist: 0 })
            : j,
      ),
    };
    if (parts.clearance !== undefined) {
      const status: boolean | undefined = parts.clearance(
        poseBones(body, turned, resolve.prepared(), HUMAN_BONES_SHOULDERS),
      );
      if (status !== undefined) return status;
    }
    const moved: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      poseBones(body, turned, resolve.prepared(), parts.carried);
    return testHumanDigitPenetration(body, moved, [
      ...parts.still,
      ...parts.placeCarried(moved),
    ]);
  }
  let lo: number = 0;
  let hi: number = range.max;
  if (
    parts === undefined
      ? testHumanDigitPenetration(body, first.bones)
      : testHumanDigitPenetration(body, first.bones, parts.placed)
  )
    while (hi - lo > AutoMovieEngineRomTolerance) {
      const mid: number = (lo + hi) / 2;
      if (sinks(mid)) lo = mid;
      else hi = mid;
    }
  else hi = lo;
  return hanging(resolve.fingers, hi);
}

/*
 * The relaxed arms' joints at a shoulder abduction: the hands' relaxed shape,
 * the abduction and the standing elbow.
 */
function hanging(fingers: IFingers, abduction: number): IJoints {
  const out: IJoints = {};
  for (const side of ["left", "right"] as const) {
    Object.assign(out, fingers[side]);
    out[`${side}UpperArm`] = [0, abduction, 0];
    out[`${side}LowerArm`] = [STAND_ELBOW, 0, 0];
  }
  return out;
}

/*
 * The quiet stance with its arms hung at a shoulder abduction, resolved whole,
 * its digits put back to the stated shape, and its bones.
 */
function hangingResolved(
  resolve: IHangingResolve,
  abduction: number,
): IHangingResolved {
  const joints: IJoints = hanging(resolve.fingers, abduction);
  const posture: IAutoMovieMotionHumanPosture = {
    ...resolve.standing,
    joints: { ...joints, ...resolve.standing.joints },
  };
  const resolved: IAutoMoviePose = resolveHumanPosture(
    resolve.body,
    posture,
    undefined,
    undefined,
    resolve.prepared,
  ).pose;
  const pose: IAutoMoviePose = {
    ...resolved,
    joints: resolved.joints.map(
      (j: IAutoMovieJointPose): IAutoMovieJointPose => {
        const a: readonly [number, number, number] | undefined = joints[j.bone];
        return a === undefined || !DIGIT.test(j.bone)
          ? j
          : { bone: j.bone, flexion: a[0], abduction: a[1], twist: a[2] };
      },
    ),
  };
  return {
    pose,
    bones: poseBones(resolve.body, pose, resolve.prepared()),
  };
}

/*
 * The first candidate split into the bones the upper arms carry and the rest:
 * the rest's colliders placed once, the carried ones' placement, and the
 * digits' hanging clearance.
 */
function hangingParts(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
): IHangingParts {
  const carried: ReadonlySet<AutoMovieHumanoidBone> = below(body, [
    "leftUpperArm",
    "rightUpperArm",
  ]);
  const placeCarried: (
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  ) => IHumanColliderPlacementPlaced[] = prepareHumanCollidersPlaced(
    body,
    carried,
  );
  const still: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
    prepareHumanCollidersPlaced(
      body,
      new Set(
        [...humanColliderBones(body)].filter(
          (bone: AutoMovieHumanoidBone): boolean => !carried.has(bone),
        ),
      ),
    )(bones);
  const placed: IAutoMovieMotionHumanColliders.IPlaced[] = [
    ...still,
    ...placeCarried(bones),
  ];
  return {
    carried,
    still,
    placeCarried,
    placed,
    clearance: prepareHumanDigitHanging(
      body,
      bones,
      placed,
      below(body, ["leftUpperArm"]),
      below(body, ["rightUpperArm"]),
    ),
  };
}

/*
 * The given bones and every bone the rig hangs below them.
 */
function below(
  body: IAutoMovieMotionHumanBody,
  roots: readonly AutoMovieHumanoidBone[],
): ReadonlySet<AutoMovieHumanoidBone> {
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
  return new Set(out);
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
 * Each hand's relaxed digit angles.
 */
type IFingers = Record<AutoMovieHumanSide, IJoints>;

/*
 * What a whole resolve of the hanging arms reads.
 */
interface IHangingResolve {
  body: IAutoMovieMotionHumanBody;
  fingers: IFingers;
  standing: IAutoMovieMotionHumanPosture;
  prepared: IAutoMoviePoseResolution.Getter;
}

/*
 * A hanging candidate's shaped pose and its bones.
 */
interface IHangingResolved {
  pose: IAutoMoviePose;
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;
}

/*
 * The first candidate's carried and still parts.
 */
interface IHangingParts {
  /*
   * The upper arms and every bone below them.
   */
  carried: ReadonlySet<AutoMovieHumanoidBone>;

  /*
   * The colliders the upper arms do not carry, placed once.
   */
  still: readonly IAutoMovieMotionHumanColliders.IPlaced[];
  placeCarried: (
    bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  ) => IHumanColliderPlacementPlaced[];

  /*
   * Every collider of the first candidate.
   */
  placed: IAutoMovieMotionHumanColliders.IPlaced[];
  clearance:
    | ((
        shoulders: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
      ) => boolean | undefined)
    | undefined;
}
