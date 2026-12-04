import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import {
  prepareFitHumanPlants,
} from "../../posture/internal/prepareFitHumanPlants";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import {
  prepareResolveHumanPosture,
} from "../../posture/internal/prepareResolveHumanPosture";
import type { IJumpStateLeg } from "./IJumpStateLeg";
import type { IJumpStateState } from "./IJumpStateState";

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
 * Only achieved ankles and knees are consumed after full canonical endpoint
 * resolution.
 */
const JUMP_STATE_LEG_BONES: readonly AutoMovieHumanoidBone[] = [
  "leftFoot",
  "rightFoot",
  "leftLowerLeg",
  "rightLowerLeg",
];
