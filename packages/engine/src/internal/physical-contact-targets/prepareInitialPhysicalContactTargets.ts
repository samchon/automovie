import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePlanPhysicalContactTargets,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareProjectPhysicalTargets } from "../physical-simulation/prepareProjectPhysicalTargets";
import { prepareRebasePhysicalTargets } from "../physical-joint-targets/prepareRebasePhysicalTargets";

/**
 * Project a body's authored joint limits and place the coherent tree at its
 * actual root.
 */
export function prepareInitialPhysicalContactTargets(
  profile: IAutoMoviePhysicalProfile,
  body: string,
): (
  moment: Pick<
    IAutoMoviePlanPhysicalContactTargets.IInput,
    "targets" | "actual"
  >,
) => Record<string, IAutoMovieRigidTransform> {
  try {
    const root: string = profile.segments.find(
      (segment: IAutoMoviePhysicalSegment): boolean =>
        !profile.joints.some(
          (joint: IAutoMoviePhysicalJoint): boolean =>
            joint.child === segment.bone,
        ),
    )!.bone;
    const project: ReturnType<typeof prepareProjectPhysicalTargets> =
      prepareProjectPhysicalTargets(profile);
    const rebase = prepareRebasePhysicalTargets(root);
    return ({ targets, actual }) =>
      rebase(project(targets).targets, actual[body]![root]!);
  } catch (error) {
    // Preserve the planner's earlier admission checks before replaying this fault.
    return (): never => {
      throw error;
    };
  }
}
