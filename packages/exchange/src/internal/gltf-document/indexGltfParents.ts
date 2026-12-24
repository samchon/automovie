import type { Node } from "@gltf-transform/core";

/**
 * Finds the parent of every node.
 *
 * glTF's node hierarchy is a set of disjoint strict trees (glTF 2.0, section
 * 3.5, "Nodes and Hierarchy"), but glTF-transform's `addChild` does not prevent
 * a loop.
 *
 * @param cut Is told every node at which a loop was opened, which then has no parent.
 *   Without it a loop is refused.
 */
export function indexGltfParents(
  nodes: readonly Node[],
  cut?: (node: Node) => void,
): Map<Node, Node> {
  const parents: Map<Node, Node> = new Map<Node, Node>();
  for (const node of nodes)
    for (const child of node.listChildren()) parents.set(child, node);

  const rooted: Set<Node> = new Set<Node>();
  for (const node of nodes) {
    const walked: Set<Node> = new Set<Node>();
    let ancestor: Node | undefined = node;
    while (ancestor !== undefined && rooted.has(ancestor) === false) {
      if (walked.has(ancestor)) {
        if (cut === undefined)
          throw new Error(
            `glTF node "${node.getName()}" has an ancestor cycle through "${ancestor.getName()}"`,
          );
        parents.delete(ancestor);
        cut(ancestor);
        break;
      }
      walked.add(ancestor);
      ancestor = parents.get(ancestor);
    }
    for (const visited of walked) rooted.add(visited);
  }
  return parents;
}
