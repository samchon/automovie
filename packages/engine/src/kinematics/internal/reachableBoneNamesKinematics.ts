import {
  AutoMovieHumanoidBone,
  IAutoMovieSkeleton,
  type IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import {
  indexSkeletonTopologyKinematics,
} from "./indexSkeletonTopologyKinematics";

/*
 * The bones a skeleton's forward-kinematics walk reaches: every bone whose
 * parent chain ends at a null-parent root.
 *
 * The list depends on parent links only, so it is exactly the bones
 * resolvePose returns for any pose. A bone can be declared in
 * `skeleton.bones` yet be detached, with an undeclared parent or a cyclic
 * chain, and then `resolvePose` omits it; a validator gates on this list before
 * reading a bone's resolved position so such a rig is reported instead of
 * crashing the lookup.
 * Parameter skeleton: Rig whose reachable bones are listed.
 * Parameter topology: Index of the same, unchanged skeleton from
 * AutoMovieEngineKinematics.indexSkeletonTopology; omitted, one is built for this call.
 * Returns: A new list, each name once, the caller may modify without affecting `topology`.
 */
export function reachableBoneNamesKinematics(
  skeleton: IAutoMovieSkeleton,
  topology: IAutoMovieSkeletonTopology = indexSkeletonTopologyKinematics(skeleton),
): AutoMovieHumanoidBone[] {
  return [...topology.reachableBones];
}
