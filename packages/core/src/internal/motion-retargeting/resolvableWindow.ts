import {
  AutoMovieHumanoidBone,
  type IAutoMoviePlantChain,
  type IAutoMovieSkeletonTopology,
} from "@automovie/interface";

/**
 * Every bone of the chain resolves on the rig's FK walk.
 */
export function resolvableWindow(
  chain: IAutoMoviePlantChain,
  topology: IAutoMovieSkeletonTopology,
): boolean {
  return [chain.effector, chain.upper, chain.lower].every(
    (bone: AutoMovieHumanoidBone): boolean =>
      topology.reachableBones.includes(bone),
  );
}
