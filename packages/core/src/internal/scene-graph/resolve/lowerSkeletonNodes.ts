import { AutoMovieGeometryTransform } from "@automovie/geometry";
import {
  IAutoMovieNode,
  type IAutoMovieLowerSkeletonNodes,
} from "@automovie/interface";

import {
  AutoMovieCoreMotionRootNodeId,
} from "../../../resolve/AutoMovieCoreMotionRootNodeId";

const identity = AutoMovieGeometryTransform.identity;
const of = AutoMovieGeometryTransform.of;

/**
 * Create rest-pose nodes for an admitted skeleton, under one synthetic
 * identity group.
 *
 * The optional prefix qualifies root, bone and parent identifiers. The group
 * can be parented at the supplied placement. Bone rest translation and
 * rotation are borrowed, and each output transform gets a fresh scale.
 */
export function lowerSkeletonNodes(
  props: IAutoMovieLowerSkeletonNodes.IProps,
): IAutoMovieNode[] {
  const prefix: string = props.prefix ?? "";
  const rootId: string = `${prefix}${AutoMovieCoreMotionRootNodeId}`;
  const nodes: IAutoMovieNode[] = [
    {
      id: rootId,
      name: null,
      parent: props.rootParent ?? null,
      kind: "group",
      transform: identity(),
      mesh: null,
      camera: null,
      light: null,
      skin: null,
    },
  ];
  for (const bone of props.skeleton.bones)
    nodes.push({
      id: `${prefix}${bone.bone}`,
      name: null,
      parent: bone.parent === null ? rootId : `${prefix}${bone.parent}`,
      kind: "bone",
      transform: of(bone.rest.translation, bone.rest.rotation),
      mesh: null,
      camera: null,
      light: null,
      skin: null,
    });
  return nodes;
}
