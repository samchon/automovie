import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonTopology,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineBoneIndex } from "../AutoMovieEngineBoneIndex";
import { indexSkeletonTopologyKinematics } from "./indexSkeletonTopologyKinematics";
import { jointToQuaternionKinematics } from "./jointToQuaternionKinematics";
import { resolvePoseBone } from "./resolvePoseBone";
import { skeletonJointAxesKinematics } from "./skeletonJointAxesKinematics";

/*
 * Forward kinematics: resolve a pose against its skeleton into one transform
 * per bone.
 *
 * Each bone's local rotation is its rest rotation composed with the pose's
 * articulation (jointToQuaternion); its world rotation is the parent's
 * world rotation times that, and its world position is the parent's position
 * plus the rest translation turned by the parent's world rotation. Rest scale
 * is not applied. The walk starts at the pose's `root` transform, or the origin
 * with identity rotation when it is `null`, and visits parents before children,
 * so the result lists bones in that order. The renderer uses `localRotation`;
 * validators and solvers use the world fields.
 *
 * Only bones reachable from a null-parent root are resolved. A bone with an
 * undeclared parent, in a detached subtree or in a parent cycle is omitted, and
 * a skeleton without a root resolves to an empty array; callers that need a
 * bone gate on reachableBoneNames, which reports the same set. A joint
 * for an undeclared or unreachable bone contributes no transform, but every
 * authored record is still admitted in order; a repeated bone takes the later
 * joint. An optional requested set returns only its reachable bones and
 * computes their ancestors, pruning unrelated subtrees after admission.
 * Parameter pose: Joint angles and root transform to resolve.
 * Parameter skeleton: Rig the pose articulates.
 * Parameter jointAxes: Per-bone clinical axes, such as `AutoMovieEngineHumanoidJointAxes`, for
 * the bones that declare none of their own (skeletonJointAxes); a bone
 * in neither uses the default basis.
 * Parameter restFrames: Per-bone rest frames that read the joint angles as
 * clinical, such as `AutoMovieEngineHumanoidRestFrame`; an absent bone reads its angles as
 * rest-relative.
 * Parameter topology: Index of the same, unchanged skeleton from
 * AutoMovieEngineKinematics.indexSkeletonTopology, reused across poses; omitted, one is built
 * for this call.
 * Parameter requested: Optional output bone set; omitted, resolve every reachable
 * bone. Ancestors are computed internally and need not be requested.
 */
export function resolvePoseKinematics(
  pose: IAutoMoviePose,
  skeleton: IAutoMovieSkeleton,
  jointAxes?:
    | Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>
    | undefined,
  restFrames?:
    | Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
    | undefined,
  topology: IAutoMovieSkeletonTopology = indexSkeletonTopologyKinematics(
    skeleton,
  ),
  requested?: readonly AutoMovieHumanoidBone[],
): IAutoMovieResolvedBone[] {
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    skeletonJointAxesKinematics(skeleton, jointAxes);
  const articulation: (IAutoMovieQuaternion | undefined)[] = [];
  for (const joint of pose.joints)
    articulation[AutoMovieEngineBoneIndex[joint.bone]] =
      jointToQuaternionKinematics(
        joint,
        axes[joint.bone],
        restFrames?.[joint.bone],
      );

  // The requested bones and their ancestors.
  const required: boolean[] = [];
  if (requested !== undefined)
    for (const name of requested) {
      let bone: AutoMovieHumanoidBone | null | undefined = name;
      while (
        bone !== null &&
        bone !== undefined &&
        required[AutoMovieEngineBoneIndex[bone]] !== true
      ) {
        const at: AutoMovieHumanoidBone = bone;
        required[AutoMovieEngineBoneIndex[at]] = true;
        bone = skeleton.bones.find(
          (candidate: IAutoMovieBone): boolean => candidate.bone === at,
        )?.parent;
      }
    }

  const resolved: IAutoMovieResolvedBone[] = [];
  function walk(
    bone: IAutoMovieBone,
    parentWorldRot: IAutoMovieQuaternion,
    parentWorldPos: IAutoMovieVector3,
  ): void {
    const index: number = AutoMovieEngineBoneIndex[bone.bone];
    if (requested !== undefined && required[index] !== true) return;
    const reading: IAutoMovieResolvedBone = resolvePoseBone(
      bone,
      parentWorldRot,
      parentWorldPos,
      articulation[index] ?? IDENTITY,
    );
    if (requested === undefined || requested.includes(bone.bone))
      resolved.push(reading);
    for (const child of topology.children[index] ?? [])
      walk(child, reading.worldRotation, reading.worldPosition);
  }
  const rootTranslation: IAutoMovieVector3 =
    pose.root?.translation ?? ORIGIN;
  const rootRotation: IAutoMovieQuaternion = pose.root?.rotation ?? IDENTITY;
  for (const root of topology.roots) walk(root, rootRotation, rootTranslation);
  return resolved;
}

/*
 * The articulation and the root of a pose that gives none: read only.
 */
const IDENTITY: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();

/*
 * The origin of a pose without a root: read only.
 */
const ORIGIN: IAutoMovieVector3 = AutoMovieEngineVector3.create(0, 0, 0);
