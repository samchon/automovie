import type { IAutoMovieSpaceLayer } from "@automovie/interface";

/** Begin the layer of one building, whose spaces all lie in the one of its own id. */
export function buildingLayer(id: string): IAutoMovieSpaceLayer {
  return {
    id,
    units: [{ id, spaces: [id] }],
    spaces: [{ id, kind: "building", parent: null, cells: [] }],
    boundaries: [],
    openings: [],
    connectors: [],
    elements: [],
  };
}
