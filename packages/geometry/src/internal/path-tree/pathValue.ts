import type { IPathTree } from "./IPathTree";

/** The value filed under a path, without making a node. */
export function pathValue<Step, Value>(
  tree: IPathTree<Step, Value>,
  path: Iterable<Step>,
): Value | undefined {
  let node: IPathTree<Step, Value> | undefined = tree;
  for (const step of path) {
    node = node.next.get(step);
    if (!node) return undefined;
  }
  return node.value;
}
