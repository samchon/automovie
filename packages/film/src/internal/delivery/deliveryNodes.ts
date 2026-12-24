import type { IAutoMovieFilmDeliveryPlan } from "@automovie/interface";

import type { IDeliveryNode } from "./IDeliveryNode";

export function deliveryNodes(
  resources: readonly IAutoMovieFilmDeliveryPlan.IResource[], document: string,
): { nodes: IDeliveryNode[]; parents: Int32Array } | null {
  const nodes: IDeliveryNode[] = [];
  for (const resource of resources) {
    if (resource.type !== "node" || resource.path[0] !== document || resource.path[1] !== "nodes" ||
      resource.property !== "record") continue;
    if (
      resource.path[2] !== String(nodes.length) ||
      typeof resource.value !== "string"
    )
      return null;
    const node: IDeliveryNode = JSON.parse(resource.value);
    if (!node || typeof node !== "object" || Array.isArray(node)) return null;
    for (const [key, width] of [
      ["matrix", 16],
      ["translation", 3],
      ["rotation", 4],
      ["scale", 3],
      ["weights", null],
    ] as const) {
      const tuple: ArrayLike<number> | undefined = node[key];
      if (tuple !== undefined && (!Array.isArray(tuple) || (width !== null &&
        tuple.length !== width) ||
        !tuple.every((entry: unknown): boolean => typeof entry === "number"))) return null;
    }
    nodes.push(node);
  }
  const parents: Int32Array = new Int32Array(nodes.length).fill(-1);
  for (const [i, node] of nodes.entries()) {
    if (node.children !== undefined && !Array.isArray(node.children))
      return null;
    for (const child of node.children ?? []) {
      if (
        !(Number.isSafeInteger(child) &&
        child > i &&
        child < nodes.length &&
        parents[child] === -1)
      )
        return null;
      parents[child] = i;
    }
  }
  return { nodes, parents };
}
