import type {
  IAutoMoviePhysicalContactBinding,
  IAutoMoviePhysicalPointBound,
  IAutoMoviePhysicalProfile,
  IAutoMoviePlanPhysicalContactTargets,
} from "@automovie/interface";

import type { IPhysicalContactTargetBonesContactChains } from "./IPhysicalContactTargetBonesContactChains";

/**
 * Select the original actuator chains, or hold every joint for self avoidance.
 */
export function preparePhysicalContactTargetBones(
  profile: IAutoMoviePhysicalProfile,
  selfAvoidance: IAutoMoviePlanPhysicalContactTargets.IInput["selfAvoidance"],
): (input: IPhysicalContactTargetBonesContactChains) => readonly string[] {
  if (selfAvoidance) {
    try {
      const children: string[] = profile.joints.map((joint) => joint.child);
      return () => children;
    } catch (error) {
      // The single-body planner checks its contact rows before asking for bones.
      return (): never => {
        throw error;
      };
    }
  }
  return (input): string[] =>
    [
      ...input.bindings.flatMap(
        (binding: IAutoMoviePhysicalContactBinding): string[] =>
          binding.weight > 0 ? binding.chain : [],
      ),
      ...(input.pointBounds ?? []).flatMap(
        (bound: IAutoMoviePhysicalPointBound): string[] => bound.chain,
      ),
    ].filter((bone, index, list) => list.indexOf(bone) === index);
}
