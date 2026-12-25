import type { IPathTree } from "./IPathTree";

/** The one node of a path, made when it is first asked for. */
export function pathNode<Step, Value>(
  tree: IPathTree<Step, Value>,
  path: Iterable<Step>,
): IPathTree<Step, Value> {
  let node: IPathTree<Step, Value> = tree;
  for (const step of path) {
    let next: IPathTree<Step, Value> | undefined = node.next.get(step);
    if (!next) node.next.set(step, next = { next: new Map() });
    node = next;
  }
  return node;
}
