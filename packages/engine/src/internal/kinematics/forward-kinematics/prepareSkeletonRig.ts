import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import { AutoMovieEngineBoneIndex } from "../../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineBoneNames } from "../../../kinematics/AutoMovieEngineBoneNames";
import { AutoMovieEngineDefaultJointAxes } from "../../../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineKinematics } from "../../../kinematics/AutoMovieEngineKinematics";
import type { IPreparedJointConvention } from "./IPreparedJointConvention";
import type { IPreparedRigJoint } from "./IPreparedRigJoint";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { copyJointAxes } from "./copyJointAxes";
import { copyRestFrame } from "./copyRestFrame";
import { definedConventionBones } from "./definedConventionBones";
import type { IPoseFrameNode } from "./IPoseFrameNode";
import { preparePoseFrameTables } from "./preparePoseFrameTables";
import { prepareAdmitPreparedAngles } from "./prepareAdmitPreparedAngles";
import { prepareAdmitPreparedJoint } from "./prepareAdmitPreparedJoint";
import { prepareJointConvention } from "./prepareJointConvention";
import { prepareWriteArticulation } from "./prepareWriteArticulation";

/**
 * Capture the skeleton and its joint conventions for repeated reads.
 *
 * Index frames in depth-first pre-order. Capture conventions even for bones
 * outside the reachable topology.
 */
export function prepareSkeletonRig(
  skeleton: IAutoMovieSkeleton,
  jointAxes:
    | Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>
    | undefined,
  restFrames:
    | Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
    | undefined,
  topology: IAutoMovieSkeletonTopology,
): IPreparedSkeletonRig {
  const fallbackAxes: IAutoMovieJointAxes = copyJointAxes(
    AutoMovieEngineDefaultJointAxes,
  );
  const fallback: IPreparedJointConvention = prepareJointConvention(
    fallbackAxes,
    undefined,
  );
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> = {};
  const conventions: (IPreparedJointConvention | undefined)[] = [];
  const given: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    AutoMovieEngineKinematics.skeletonJointAxes(skeleton, jointAxes);
  for (const bone of definedConventionBones(given)) {
    const own: IAutoMovieJointAxes = copyJointAxes(given[bone]!);
    const frame: IAutoMovieRestFrame | undefined = restFrames?.[bone];
    axes[bone] = own;
    conventions[AutoMovieEngineBoneIndex[bone]] = prepareJointConvention(
      own,
      frame === undefined ? undefined : copyRestFrame(frame),
    );
  }
  if (restFrames !== undefined)
    for (const bone of definedConventionBones(restFrames)) {
      if (axes[bone] !== undefined) continue;
      axes[bone] = fallbackAxes;
      conventions[AutoMovieEngineBoneIndex[bone]] = prepareJointConvention(
        fallbackAxes,
        copyRestFrame(restFrames[bone]!),
      );
    }

  // A bone, then its whole subtree, from the bone's row.
  function subtree(
    bone: IAutoMovieBone,
    parent: number,
    row: number,
  ): IPoseFrameNode[] {
    const below: IPoseFrameNode[] = [];
    for (const child of topology.children[
      AutoMovieEngineBoneIndex[bone.bone]
    ] ?? [])
      below.push(...subtree(child, row, row + 1 + below.length));
    return [
      {
        name: bone.bone,
        parent,
        span: 1 + below.length,
        translation: AutoMovieEngineVector3.copy(bone.rest.translation),
        rotation: AutoMovieEngineQuaternion.copy(bone.rest.rotation),
      },
      ...below,
    ];
  }
  const nodes: IPoseFrameNode[] = [];
  for (const root of topology.roots)
    nodes.push(...subtree(root, -1, nodes.length));
  const bones: Int32Array = Int32Array.from(
    nodes,
    ({ name }: IPoseFrameNode): number =>
      AutoMovieEngineBoneIndex[name],
  );
  const rows: Int32Array = new Int32Array(AutoMovieEngineBoneNames.length).fill(
    -1,
  );
  bones.forEach((bone: number, row: number): void => {
    rows[bone] = row;
  });
  function jointOf(
    convention: IPreparedJointConvention,
    row: number,
  ): IPreparedRigJoint {
    return {
      row,
      check: prepareAdmitPreparedAngles(convention),
      admit: prepareAdmitPreparedJoint(convention),
      write: prepareWriteArticulation(row),
    };
  }
  return {
    tables: preparePoseFrameTables(nodes),
    rows,
    bones,
    joints: AutoMovieEngineBoneNames.map(
      (_: AutoMovieHumanoidBone, bone: number): IPreparedRigJoint =>
        jointOf(conventions[bone] ?? fallback, rows[bone]!),
    ),
    unnamed: jointOf(fallback, -1),
    conventions,
    fallback,
    axes,
  };
}
