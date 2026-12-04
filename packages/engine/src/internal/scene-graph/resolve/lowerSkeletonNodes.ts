import { IAutoMovieNode, type IAutoMovieLowerSkeletonNodes } from "@automovie/interface";
import { AutoMovieEngineTransform } from "../../../math/AutoMovieEngineTransform";
import {
  AutoMovieEngineMotionRootNodeId,
} from "../../../resolve/AutoMovieEngineMotionRootNodeId";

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
  const rootId: string = `${prefix}${AutoMovieEngineMotionRootNodeId}`;
  const nodes: IAutoMovieNode[] = [
    {
      id: rootId,
      name: null,
      parent: props.rootParent ?? null,
      kind: "group",
      transform: AutoMovieEngineTransform.identity(),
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
      transform: AutoMovieEngineTransform.of(bone.rest.translation, bone.rest.rotation),
      mesh: null,
      camera: null,
      light: null,
      skin: null,
    });
  return nodes;
}
