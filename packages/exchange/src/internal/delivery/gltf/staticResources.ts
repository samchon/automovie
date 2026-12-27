import type { IAutoMovieFilmDeliveryPlan } from "@automovie/interface";

import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfNode } from "./IGltfNode";

/**
 * The nodes of a file at rest, which the film compiler reads to measure how far a turn or
 * a reduced skin moves what hangs from it. The vertices are already rounded and stay here.
 */
export function staticResources(
  { nodes }: Pick<IGltfAsset, "nodes">,
  entryId: string,
): IAutoMovieFilmDeliveryPlan.IResource[] {
  return nodes.map(
    (node: IGltfNode, index: number): IAutoMovieFilmDeliveryPlan.IResource => ({
      type: "node",
      path: [entryId, "nodes", String(index)],
      property: "record",
      value: JSON.stringify(node),
    }),
  );
}
