import type { AutoMovieGeometryKinematicsTypes } from "@automovie/geometry";
import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySkeletonBonesOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieBone,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonTopology,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRateLink } from "./IRateLink";
import { countDefined } from "./countDefined";

const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;
const add = AutoMovieGeometryVector3.add;
const cross = AutoMovieGeometryVector3.cross;
const subtract = AutoMovieGeometryVector3.subtract;

export function prepareResolveBoneRates(
  topology: IAutoMovieSkeletonTopology,
): (
  bones: IAutoMovieResolvedBones,
  localBodyAngularRates: readonly (IAutoMovieVector3 | undefined)[],
  root: AutoMovieGeometryKinematicsTypes.IAutoMovieGeometryKinematicsRootRate,
) =>
  | (
      | AutoMovieGeometryKinematicsTypes.IAutoMovieGeometryKinematicsBoneRate
      | undefined
    )[]
  | undefined {
  // Every bone, parents first, with its own and its parent's index.
  const links: IRateLink[] = [];
  function list(bone: IAutoMovieBone, parent: number): void {
    const index: number = BONE_INDEX[bone.bone];
    links.push({ bone: bone.bone, index, parent });
    for (const child of topology.children[index] ?? []) list(child, index);
  }
  for (const bone of topology.roots) list(bone, -1);
  return (
    bones: IAutoMovieResolvedBones,
    localBodyAngularRates: readonly (IAutoMovieVector3 | undefined)[],
    root: AutoMovieGeometryKinematicsTypes.IAutoMovieGeometryKinematicsRootRate,
  ):
    | (
        | AutoMovieGeometryKinematicsTypes.IAutoMovieGeometryKinematicsBoneRate
        | undefined
      )[]
    | undefined => {
    const resolved: (
      | AutoMovieGeometryKinematicsTypes.IAutoMovieGeometryKinematicsBoneRate
      | undefined
    )[] = [];
    for (const link of links) {
      // A bone below one the snapshot lacks is never visited.
      const parentRate:
        | AutoMovieGeometryKinematicsTypes.IAutoMovieGeometryKinematicsBoneRate
        | undefined = link.parent < 0 ? root : resolved[link.parent];
      if (parentRate === undefined) continue;
      const bone: IAutoMovieResolvedBone | undefined = bones[link.index];
      if (bone === undefined) continue;

      const local: IAutoMovieVector3 | undefined =
        localBodyAngularRates[link.index];
      if (local === undefined || bone.bone !== link.bone) return undefined;

      // A fixed offset moves with the parent only. The child's own rotation
      // affects its attached mass points later, not its joint origin here.
      const offset: IAutoMovieVector3 = subtract(
        bone.worldPosition,
        link.parent < 0 ? root.position : bones[link.parent]!.worldPosition,
      );
      const linear: IAutoMovieVector3 = add(
        parentRate.linear,
        cross(parentRate.angular, offset),
      );

      // Right-trivialized local rates live in the moving child frame, so the
      // complete child world rotation carries them into the common frame.
      const angular: IAutoMovieVector3 = add(
        parentRate.angular,
        rotateVector(bone.worldRotation, local),
      );
      resolved[link.index] = { linear, angular };
    }

    // A supplied descendant below a missing ancestor or a detached subtree was
    // never visited and cannot receive an inferred parent rate.
    return countDefined(resolved) === countDefined(bones)
      ? resolved
      : undefined;
  };
}
