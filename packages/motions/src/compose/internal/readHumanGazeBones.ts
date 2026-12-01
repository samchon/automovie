import { AutoMovieEngineTransform } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTurnHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { turnHumanPosture } from "../../posture/internal/turnHumanPosture";

/*
 * Read actual gaze frames through the body's demand of the mode's names: the
 * posture's set joints and root by forward kinematics, its limb goals ignored
 * (the trunk, the head and the eyes depend on no limb goal).
 * Parameter body: The unchanged canonical body owning its genuine FK producer.
 * Parameter posture: The current raw authored posture, retaining whole-body root
 * rotation.
 * Parameter mode: The existing direction, cervical-rest or eye-solving name set.
 * Parameter joints: Current ordered authored override, or the posture's ordinary
 * joints.
 * Returns: Fresh demanded maps/frames after every current joint receives
 * ordinary ordered admission.
 */
export function readHumanGazeBones(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  mode: Mode,
  joints: IAutoMovieMotionHumanPosture["joints"] = posture.joints,
): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
  const read: IAutoMovieSkeletonPoseResolution.ITupleReader =
    body.poseResolution.prepareTuples(NAMES[mode]);
  const turned: IAutoMovieMotionHumanTurnHumanPosture.ITurned =
    turnHumanPosture({ ...posture, limbs: {} });
  return read(joints)(
    {
      skeleton: body.skeleton.id,
      root: AutoMovieEngineTransform.of(turned.position, turned.rotation),
    },
  );
}

/*
 * Existing gaze observations; each set names only the actual returned frames.
 */
type Mode = "direction" | "head" | "eyes";

/*
 * Original eye-midpoint, cervical-rest and final-eye frame demands.
 */
const NAMES: Readonly<Record<Mode, ReadonlySet<AutoMovieHumanoidBone>>> = {
  direction: new Set<AutoMovieHumanoidBone>(["hips", "leftEye", "rightEye"]),
  head: new Set<AutoMovieHumanoidBone>(["hips", "head"]),
  eyes: new Set<AutoMovieHumanoidBone>(["head", "leftEye", "rightEye"]),
};
