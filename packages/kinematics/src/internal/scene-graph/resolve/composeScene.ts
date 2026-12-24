import { IAutoMovieNode, IAutoMovieTransform } from "@automovie/interface";

import { prepareSceneComposition } from "./prepareSceneComposition";

/**
 * Compose a fresh map of node world matrices from parent-local transforms.
 *
 * An optional local override replaces the corresponding rest transform. Nodes
 * can be supplied in any order. Duplicate identifiers, missing parents and
 * parent cycles throw. Matrix composition preserves shear from nested scales
 * and rotations.
 */
export function composeScene(
  nodes: IAutoMovieNode[],
  localOverrides?: Map<string, IAutoMovieTransform>,
): Map<string, number[]> {
  const byId = new Map<string, number>();
  for (const [index, node] of nodes.entries()) {
    if (byId.has(node.id))
      throw new Error(`node id "${node.id}" is duplicated at nodes[${index}].id`);
    byId.set(node.id, index);
  }
  const compose = prepareSceneComposition(nodes, byId);
  return compose(nodes.map((node) => localOverrides?.get(node.id)));
}
