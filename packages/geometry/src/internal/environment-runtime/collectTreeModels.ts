import type { IPathTree } from "../path-tree/IPathTree";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { sortedRows } from "./sortedRows";

/** Append every model of a tree with its poses, in one order for every tree of the same structure. */
export function collectTreeModels(
  tree: IPathTree<string, IEnvironmentInput.IModel> | undefined,
  models: IEnvironmentInput.IModel[],
): void {
  if (!tree) return;
  if (tree.value) collectModels(tree.value, models);
  for (const [, child] of sortedRows(tree.next)) collectTreeModels(child, models);
}

function collectModels(model: IEnvironmentInput.IModel, models: IEnvironmentInput.IModel[]): void {
  models.push(model);
  if (model.poses) for (const [, pose] of sortedRows(model.poses)) collectModels(pose, models);
}
