import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFitHumanPlants } from "../../posture/internal/prepareFitHumanPlants";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * Read a jump phase's achieved canonical endpoint, including its ordinary final
 * clamp and planted refit, before a free phase inherits that shape. This reads
 * the law's own posture, not arbitrary composed overlays or cuts.
 * Parameter body: The actual unchanged body.
 * Returns: The reader, at the law's already lowered raw endpoint, of owned
 * canonical joint values and root-local achieved foot/knee geometry. It
 * refuses an endpoint after a whole-body flight rotation or without a
 * physical canonical root.
 */
export function prepareJumpState(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => IJumpStateState {
  const legs: IHumanPoseBones = preparePoseBones(body, JUMP_STATE_LEG_BONES);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const fit: ReturnType<typeof prepareFitHumanPlants> =
    prepareFitHumanPlants(body);
  return (posture: IAutoMovieMotionHumanPosture): IJumpStateState => {
    if (posture.rotation !== undefined)
      throw new Error(
        "Jump endpoint preparation precedes whole-body flight rotation",
      );
    const resolved: IAutoMoviePose = resolve(posture).pose;
    const clamped: IAutoMoviePose = body.projection(resolved);
    const pose: IAutoMoviePose = fit(clamped, posture.limbs).pose;
    if (pose.root === null)
      throw new Error("A jump endpoint requires its physical root");
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const joint of pose.joints)
      joints[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
    const bones: IAutoMovieResolvedBones = legs({ ...pose, root: null });
    return {
      pose,
      root: { ...pose.root.translation },
      joints,
      legs: {
        left: legOf(
          bones[AutoMovieEngineBoneIndex.leftFoot]!,
          bones[AutoMovieEngineBoneIndex.leftLowerLeg]!,
        ),
        right: legOf(
          bones[AutoMovieEngineBoneIndex.rightFoot]!,
          bones[AutoMovieEngineBoneIndex.rightLowerLeg]!,
        ),
      },
    };
  };
}

/*
 * One leg's achieved geometry of its resolved foot and lower leg.
 */
function legOf(
  foot: IAutoMovieResolvedBone,
  lower: IAutoMovieResolvedBone,
): IJumpStateLeg {
  return {
    point: foot.worldPosition,
    rotation: foot.worldRotation,
    bend: lower.worldPosition,
  };
}

/*
 * Canonical endpoint data shared by the jump's free-flight shape and COM.
 */

/*
 * One achieved leg in the canonical root frame.
 */
export interface IJumpStateLeg {
  /*
   * Achieved ankle, root-frame metres.
   */
  point: IAutoMovieVector3;
  /*
   * Achieved knee used as its free bend pole, root-frame metres.
   */
  bend: IAutoMovieVector3;
  /*
   * Achieved foot rotation in the root frame.
   */
  rotation: IAutoMovieQuaternion;
}

/*
 * One finalized source state.
 */
export interface IJumpStateState {
  /*
   * Actual finalized canonical pose.
   */
  pose: IAutoMoviePose;
  /*
   * World root translation, metres.
   */
  root: IAutoMovieVector3;
  /*
   * Achieved clinical angles, degrees; neutral nulls read as zero.
   */
  joints: IAutoMovieMotionHumanPosture["joints"];
  /*
   * Achieved geometry of both legs in the canonical root frame.
   */
  legs: Record<AutoMovieHumanSide, IJumpStateLeg>;
}

/*
 * Only achieved ankles and knees are consumed after full canonical endpoint
 * resolution.
 */
export const JUMP_STATE_LEG_BONES: readonly AutoMovieHumanoidBone[] = [
  "leftFoot",
  "rightFoot",
  "leftLowerLeg",
  "rightLowerLeg",
];
