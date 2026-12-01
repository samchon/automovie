import {
  AutoMovieEngineSkeletonPose,
  AutoMovieEngineTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTurnHumanPosture,
  IAutoMoviePoseResolution,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { turnHumanPosture } from "../../posture/internal/turnHumanPosture";
import { readHumanPoseResolution } from "../../posture/internal/readHumanPoseResolution";

/*
 * Read actual gaze frames through the body's demand of the mode's names: the
 * posture's set joints and root by forward kinematics, its limb goals ignored
 * (the trunk, the head and the eyes depend on no limb goal). The demand is
 * prepared once per body and mode.
 * Parameter body: The unchanged canonical body owning its genuine FK producer.
 * Parameter posture: The current raw authored posture, retaining whole-body root
 * rotation.
 * Parameter mode: The existing direction, cervical-rest or eye-solving name set.
 * Parameter joints: Current ordered authored override, or the posture's ordinary
 * joints.
 * Parameter resolution: Exact FK workspace borrowed only for this synchronous
 * observation.
 * Returns: Fresh demanded maps/frames after every current joint receives
 * ordinary ordered admission.
 */
export function readHumanGazeBones(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  mode: Mode,
  joints: IAutoMovieMotionHumanPosture["joints"] = posture.joints,
  resolution?: IAutoMoviePoseResolution.ISource,
): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
  let readers: Partial<Record<Mode, AutoMovieEngineSkeletonPose.ITupleReader>> | undefined =
    PREPARED.get(body);
  if (readers === undefined) {
    readers = {};
    PREPARED.set(body, readers);
  }
  const read: AutoMovieEngineSkeletonPose.ITupleReader = (readers[mode] ??=
    body.poseResolution.prepareTuples(NAMES[mode]));
  const turned: IAutoMovieMotionHumanTurnHumanPosture.ITurned =
    turnHumanPosture({ ...posture, limbs: {} });
  return read(joints)(
    {
      skeleton: body.skeleton.id,
      root: AutoMovieEngineTransform.of(turned.position, turned.rotation),
    },
    readHumanPoseResolution(resolution),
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

/*
 * Each body's prepared tuple readers, by mode.
 */
const PREPARED: WeakMap<
  IAutoMovieMotionHumanBody,
  Partial<Record<Mode, AutoMovieEngineSkeletonPose.ITupleReader>>
> = new WeakMap();
