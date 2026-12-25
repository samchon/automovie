import type { IPathTree } from "./IPathTree";

/** Every filed value, a path before the paths that continue it. */
export function* pathValues<Step, Value>(
  tree: IPathTree<Step, Value>,
): Generator<Value> {
  if (tree.value !== undefined) yield tree.value;
  for (const next of tree.next.values()) yield* pathValues(next);
}
