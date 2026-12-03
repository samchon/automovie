import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineBoneIndex } from "../AutoMovieEngineBoneIndex";
import { AutoMovieEngineBoneNames } from "../AutoMovieEngineBoneNames";
import { AutoMovieEngineDefaultJointAxes } from "../AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineKinematics } from "../AutoMovieEngineKinematics";
import type { IPreparedJointConvention } from "./IPreparedJointConvention";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { PoseResolutionSnapshot } from "./PoseResolutionSnapshot";
import { prepareAdmitPreparedAngles } from "./prepareAdmitPreparedAngles";
import { prepareAdmitPreparedJoint } from "./prepareAdmitPreparedJoint";
import { composePoseFrames } from "./composePoseFrames";
import { prepareJointConvention } from "./prepareJointConvention";
import { prepareWriteArticulation } from "./prepareWriteArticulation";

/*
 * Copy a skeleton's static forward-kinematics data once.
 *
 * The rows are in depth-first pre-order: a bone, then its whole subtree, then
 * its next sibling, so a parent precedes its children and a reading's row
 * indices keep that order. The conventions cover every bone the axes or the
 * rest frames name, reached or not.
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
  const fallbackAxes: IAutoMovieJointAxes = PoseResolutionSnapshot.axes(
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
  for (const bone of PoseResolutionSnapshot.bones(given)) {
    const own: IAutoMovieJointAxes = PoseResolutionSnapshot.axes(given[bone]!);
    const frame: IAutoMovieRestFrame | undefined = restFrames?.[bone];
    axes[bone] = own;
    conventions[AutoMovieEngineBoneIndex[bone]] = prepareJointConvention(
      own,
      frame === undefined ? undefined : PoseResolutionSnapshot.frame(frame),
    );
  }
  if (restFrames !== undefined)
    for (const bone of PoseResolutionSnapshot.bones(restFrames)) {
      if (axes[bone] !== undefined) continue;
      axes[bone] = fallbackAxes;
      conventions[AutoMovieEngineBoneIndex[bone]] = prepareJointConvention(
        fallbackAxes,
        PoseResolutionSnapshot.frame(restFrames[bone]!),
      );
    }

  // A bone, then its whole subtree, from the bone's row.
  function subtree(
    bone: IAutoMovieBone,
    parent: number,
    row: number,
  ): composePoseFrames.INode[] {
    const below: composePoseFrames.INode[] = [];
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
  const nodes: composePoseFrames.INode[] = [];
  for (const root of topology.roots)
    nodes.push(...subtree(root, -1, nodes.length));
  const bones: Int32Array = Int32Array.from(
    nodes,
    ({ name }: composePoseFrames.INode): number =>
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
  ): IPreparedSkeletonRig.IJoint {
    return {
      row,
      check: prepareAdmitPreparedAngles(convention),
      admit: prepareAdmitPreparedJoint(convention),
      write: prepareWriteArticulation(row),
    };
  }
  return {
    tables: composePoseFrames.tables(nodes),
    rows,
    bones,
    joints: AutoMovieEngineBoneNames.map(
      (_: AutoMovieHumanoidBone, bone: number): IPreparedSkeletonRig.IJoint =>
        jointOf(conventions[bone] ?? fallback, rows[bone]!),
    ),
    unnamed: jointOf(fallback, -1),
    conventions,
    fallback,
    axes,
  };
}
