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
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineBoneNames } from "../../../kinematics/AutoMovieEngineBoneNames";
import type { AutoMovieEngineKinematicsJointRotation } from "../../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { identity } from "../../rotation/quaternion/identity";
import { ZERO } from "../../vectors/vector3/ZERO";
import { NO_JOINT_AXES } from "../joint-axes/NO_JOINT_AXES";
import { skeletonJointAxes } from "../joint-axes/skeletonJointAxes";
import type { IPoseCompositionTables } from "./IPoseCompositionTables";
import type { IPoseFrameNode } from "./IPoseFrameNode";
import type { IPoseFrames } from "./IPoseFrames";
import { createPoseFrames } from "./createPoseFrames";
import { prepareComposePoseFrames } from "./prepareComposePoseFrames";
import { prepareJointComposer } from "./prepareJointComposer";
import { preparePoseFrameTables } from "./preparePoseFrameTables";

/**
 * Prepare a reader of a pose's joint angles and root transform as fresh bones,
 * composed parent first by the compact composer (`prepareComposePoseFrames`)
 * over the rows the demand keeps, as ozz-animation's `LocalToModelJob`
 * (744eb9d, `src/animation/runtime/local_to_model_job.cc`) composes indexed
 * parent rows.
 *
 * Every authored joint is admitted in order on its bone's composer, and a
 * repeated bone takes the later joint; a bone outside the kept rows
 * contributes no transform. Rotations must be unit quaternions.
 *
 * @param skeleton Rig the pose articulates.
 * @param jointAxes Per-bone clinical axes for the bones that declare none.
 * @param restFrames Per-bone clinical rest frames, where given.
 * @param topology Index of the same, unchanged skeleton.
 * @param requested Output bones, or every reachable bone when omitted; their
 *   ancestors are composed and not returned.
 * @param indexed Whether a bone's output slot is its canonical index rather
 *   than its place in parent-first order.
 * @returns The reader.
 */
export function preparePoseResolution(
  skeleton: IAutoMovieSkeleton,
  jointAxes:
    | Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>
    | undefined,
  restFrames:
    | Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
    | undefined,
  topology: IAutoMovieSkeletonTopology,
  requested: readonly AutoMovieHumanoidBone[] | undefined,
  indexed: boolean,
): (pose: IAutoMoviePose) => IAutoMovieResolvedBone[] {
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    skeletonJointAxes(skeleton, jointAxes);
  const fallback: AutoMovieEngineKinematicsJointRotation.IComposer =
    prepareJointComposer(undefined, undefined);
  const composers: (AutoMovieEngineKinematicsJointRotation.IComposer | undefined)[] =
    [];
  if (axes !== NO_JOINT_AXES || restFrames !== undefined)
    for (const bone of AutoMovieEngineBoneNames) {
      const basis: IAutoMovieJointAxes | undefined = axes[bone];
      const frame: IAutoMovieRestFrame | undefined = restFrames?.[bone];
      if (basis !== undefined || frame !== undefined)
        composers[AutoMovieEngineBoneIndex[bone]] = prepareJointComposer(
          basis,
          frame,
        );
    }

  const demand: boolean[] = [];
  for (const bone of requested ?? [])
    demand[AutoMovieEngineBoneIndex[bone]] = true;

  // Reserve a bone's row before its children, and drop a row that neither
  // outputs nor parents a kept one.
  const nodes: IPoseFrameNode[] = [];
  const bones: number[] = [];
  const outputs: number[] = [];
  let nextOutput: number = 0;
  function visit(bone: IAutoMovieBone, parent: number): void {
    const place: number = nodes.length;
    const index: number = AutoMovieEngineBoneIndex[bone.bone];
    const output: number =
      requested === undefined || demand[index] === true
        ? indexed
          ? index
          : nextOutput++
        : -1;
    const node: IPoseFrameNode = {
      name: bone.bone,
      parent,
      span: 1,
      translation: bone.rest.translation,
      rotation: bone.rest.rotation,
    };
    nodes.push(node);
    bones.push(index);
    outputs.push(output);
    for (const child of topology.children[index] ?? []) visit(child, place);
    if (output < 0 && nodes.length === place + 1) {
      nodes.pop();
      bones.pop();
      outputs.pop();
    } else node.span = nodes.length - place;
  }
  for (const root of topology.roots) visit(root, -1);

  const tables: IPoseCompositionTables = preparePoseFrameTables(nodes);
  const compose: ReturnType<typeof prepareComposePoseFrames> =
    prepareComposePoseFrames(tables);
  const articulations: Float64Array = new Float64Array(4 * tables.count);
  const work: IPoseFrames = createPoseFrames(tables.count);
  const rest: IAutoMovieQuaternion = identity();
  return (pose: IAutoMoviePose): IAutoMovieResolvedBone[] => {
    const articulation: (IAutoMovieQuaternion | undefined)[] = [];
    for (const joint of pose.joints) {
      const index: number = AutoMovieEngineBoneIndex[joint.bone];
      articulation[index] = (composers[index] ?? fallback)(joint);
    }
    for (let row: number = 0; row < tables.count; ++row) {
      const q: IAutoMovieQuaternion = articulation[bones[row]!] ?? rest;
      const at: number = 4 * row;
      articulations[at] = q.x;
      articulations[at + 1] = q.y;
      articulations[at + 2] = q.z;
      articulations[at + 3] = q.w;
    }
    const { local, rotation, position }: IPoseFrames = compose(
      articulations,
      pose.root?.rotation ?? rest,
      pose.root?.translation ?? ZERO,
      work,
    );
    const resolved: IAutoMovieResolvedBone[] = [];
    for (let row: number = 0; row < tables.count; ++row) {
      const output: number = outputs[row]!;
      if (output < 0) continue;
      const q: number = 4 * row;
      const v: number = 3 * row;
      resolved[output] = {
        bone: tables.names[row]!,
        localRotation: {
          x: local[q]!,
          y: local[q + 1]!,
          z: local[q + 2]!,
          w: local[q + 3]!,
        },
        worldPosition: {
          x: position[v]!,
          y: position[v + 1]!,
          z: position[v + 2]!,
        },
        worldRotation: {
          x: rotation[q]!,
          y: rotation[q + 1]!,
          z: rotation[q + 2]!,
          w: rotation[q + 3]!,
        },
      };
    }
    return resolved;
  };
}
