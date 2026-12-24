import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import * as AutoMovieGeometrySkeletonBonesOperations from "../../../operations/AutoMovieGeometrySkeletonBonesOperations";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

/**
 * Index a skeleton's parent-child topology once, for forward-kinematics work
 * repeated over many poses of the same skeleton.
 *
 * `roots` lists the bones without a parent and `children` each bone's
 * children, both in declaration order. `reachableBones` holds every bone
 * whose parent chain ends at such a root: a bone whose parent is undeclared,
 * or whose chain is a cycle, is never entered from a root and is absent. The
 * index holds the skeleton's bone objects, so a caller that later changes
 * `skeleton.bones` builds a new one. Duplicate bone names throw before
 * traversal, because one identity cannot own two parent links or two rest
 * transforms.
 *
 * @param skeleton Rig to index; read, never modified.
 * @returns The topology.
 */
export function indexSkeletonTopology(
  skeleton: IAutoMovieSkeleton,
): IAutoMovieSkeletonTopology {
  const roots: IAutoMovieBone[] = [];
  const children: (IAutoMovieBone[] | undefined)[] = [];
  const named: boolean[] = [];
  for (const bone of skeleton.bones) {
    const index: number = BONE_INDEX[bone.bone];
    if (named[index] === true)
      throw new Error(`Skeleton topology has duplicate bone "${bone.bone}".`);
    named[index] = true;
    if (bone.parent === null) {
      roots.push(bone);
      continue;
    }
    const parent: number = BONE_INDEX[bone.parent];
    const siblings: IAutoMovieBone[] = children[parent] ?? [];
    siblings.push(bone);
    children[parent] = siblings;
  }
  const reachableBones: AutoMovieHumanoidBone[] = [];
  function walk(bone: IAutoMovieBone): void {
    reachableBones.push(bone.bone);
    for (const child of children[BONE_INDEX[bone.bone]] ?? []) walk(child);
  }
  for (const root of roots) walk(root);
  return { roots, children, reachableBones };
}
