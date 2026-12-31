import type { IPathTree } from "../path-tree/IPathTree";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { serializeModelResource } from "./serializeModelResource";
import { sortedRows } from "./sortedRows";

/** Deterministically serialize a model path-tree slice so edits to resolved resources invalidate only affected elements. */
export function serializeModelTree(
  tree: IPathTree<string, IEnvironmentInput.IModel> | undefined,
  complete: boolean,
): unknown {
  if (!tree) return null;
  return {
    value: tree.value ? serializeModelResource(tree.value, complete) : null,
    next: sortedRows(tree.next).map(([key, child]) => [key, serializeModelTree(child, complete)]),
  };
}
