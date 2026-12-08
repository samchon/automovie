import type { IAutoMovieIndexedSoftCloth } from "@automovie/interface";

import type { IIndexedSoftClothTopology } from "./IIndexedSoftClothTopology";
import type { ISoftClothEdge } from "./ISoftClothEdge";
import { inspectIndexedSoftCloth } from "./inspectIndexedSoftCloth";

/** Stretch along triangle edges and bend where two oriented faces meet. */
export function prepareIndexedSoftCloth(
  domain: IAutoMovieIndexedSoftCloth,
): IIndexedSoftClothTopology {
  const triangles: IIndexedSoftClothTopology["triangles"] = [];
  const edges: ISoftClothEdge[] = [];
  const bends: number[] = [];
  const shortest: number = inspectIndexedSoftCloth(domain, {
    triangles,
    edges,
    bends,
  });
  return { triangles, edges, bends: Int32Array.from(bends), shortest };
}
