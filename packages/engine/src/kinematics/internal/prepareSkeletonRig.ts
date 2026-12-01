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
import { composePoseFrames } from "./composePoseFrames";
import { prepareJointConvention } from "./prepareJointConvention";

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
  for (const [bone, basis] of PoseResolutionSnapshot.entries(
    AutoMovieEngineKinematics.skeletonJointAxes(skeleton, jointAxes),
  )) {
    const own: IAutoMovieJointAxes = PoseResolutionSnapshot.axes(basis);
    const frame: IAutoMovieRestFrame | undefined = restFrames?.[bone];
    axes[bone] = own;
    conventions[AutoMovieEngineBoneIndex[bone]] = prepareJointConvention(
      own,
      frame === undefined ? undefined : PoseResolutionSnapshot.frame(frame),
    );
  }
  for (const [bone, frame] of PoseResolutionSnapshot.entries(restFrames)) {
    if (axes[bone] !== undefined) continue;
    axes[bone] = fallbackAxes;
    conventions[AutoMovieEngineBoneIndex[bone]] = prepareJointConvention(
      fallbackAxes,
      PoseResolutionSnapshot.frame(frame),
    );
  }
  const nodes: composePoseFrames.INode[] = [];
  const rows: Int32Array = new Int32Array(AutoMovieEngineBoneNames.length).fill(
    -1,
  );
  function append(bone: IAutoMovieBone, parent: number): void {
    const row: number = nodes.length;
    rows[AutoMovieEngineBoneIndex[bone.bone]] = row;
    nodes.push({
      name: bone.bone,
      parent,
      span: 1,
      translation: AutoMovieEngineVector3.copy(bone.rest.translation),
      rotation: AutoMovieEngineQuaternion.copy(bone.rest.rotation),
    });
    for (const child of topology.children[
      AutoMovieEngineBoneIndex[bone.bone]
    ] ?? [])
      append(child, row);
    nodes[row]!.span = nodes.length - row;
  }
  for (const root of topology.roots) append(root, -1);
  return {
    tables: composePoseFrames.tables(nodes),
    rows,
    conventions,
    fallback,
    axes,
  };
}
