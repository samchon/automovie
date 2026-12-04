import type {
  IAutoMovieCollisionActor,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineMotionSampling } from "../../motion/AutoMovieEngineMotionSampling";

/** Prepare pose sampling and FK for a validation's fixed motion and rig. */
export function prepareValidationPose(
  actor: Pick<IAutoMovieCollisionActor, "motion" | "skeleton" | "jointAxes" | "restFrames">,
  topology: IAutoMovieSkeletonTopology,
): (t: number) => IAutoMovieResolvedBone[] {
  try {
    const sample = AutoMovieEngineMotionSampling.prepareSamplePose(
      actor.motion,
    );
    const resolve = AutoMovieEngineKinematics.prepareResolvePose(
      actor.skeleton,
      actor.jointAxes,
      actor.restFrames,
      topology,
    );
    return (t) => resolve(sample(t));
  } catch (error) {
    // Structural validation can skip a motion entirely. Refuse it only when
    // that validation reaches the first pose sample.
    return (): never => {
      throw error;
    };
  }
}
