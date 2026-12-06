import type { IAutoMoviePhysicalJoint } from "@automovie/interface";

/**
 * A bone and every bone below it, depth first.
 */
export function subtreeSolvePhysicalTargetForest(
  joints: readonly IAutoMoviePhysicalJoint[],
  bone: string,
): string[] {
  return [
    bone,
    ...joints
      .filter((joint): boolean => joint.parent === bone)
      .flatMap((joint): string[] => subtreeSolvePhysicalTargetForest(joints, joint.child)),
  ];
}
