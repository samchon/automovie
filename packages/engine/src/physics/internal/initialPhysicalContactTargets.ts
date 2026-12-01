import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePlanPhysicalContactTargets,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareProjectPhysicalTargets } from "./projectPhysicalTargets";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";

/*
 * Project a body's authored joint limits and place the coherent tree at its
 * actual root.
 */
export function prepareInitialPhysicalContactTargets(
  fixed: Pick<
    IAutoMoviePlanPhysicalContactTargets.IInput,
    "profiles" | "body"
  >,
): (
  moment: Pick<
    IAutoMoviePlanPhysicalContactTargets.IInput,
    "targets" | "actual"
  >,
) => Record<string, IAutoMovieRigidTransform> {
  const { body } = fixed;
  const profile: IAutoMoviePhysicalProfile = fixed.profiles[body]!;
  const root: string = profile.segments.find(
    (segment: IAutoMoviePhysicalSegment): boolean =>
      !profile.joints.some(
        (joint: IAutoMoviePhysicalJoint): boolean =>
          joint.child === segment.bone,
      ),
  )!.bone;
  const project: ReturnType<typeof prepareProjectPhysicalTargets> =
    prepareProjectPhysicalTargets(profile);
  return ({ targets, actual }) =>
    AutoMovieEnginePhysics.rebasePhysicalTargets(
      project(targets).targets,
      root,
      actual[body]![root]!,
    );
}
