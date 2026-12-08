import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieFitHumanPhysicalStandingPose,
  IAutoMoviePhysicalJoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanPhysicalSolePoses } from "./HumanPhysicalSolePoses";

/**
 * A joint's place in the world, read on its child segment.
 */
export function humanPhysicalSoleAnchor(
  profile: IAutoMovieFitHumanPhysicalStandingPose.IInput["profile"],
  poses: HumanPhysicalSolePoses,
  child: string,
): IAutoMovieVector3 {
  return AutoMovieEnginePhysics.preparePhysicalSupportPoint(
    profile.joints.find(
      (joint: IAutoMoviePhysicalJoint): boolean => joint.child === child,
    )!.childFrame.position,
  )(poses[child]!);
}
