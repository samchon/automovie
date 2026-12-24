import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { identity } from "../rigid-transforms/transform/identity";

export function buildingRecord(id: string): IAutoMovieBuiltEnvironment {
  return {
    version: 1,
    id,
    units: "meter",
    buildings: [{ id, element: id, space: id }],
    models: [],
    modelReferences: [],
    elements: [
      {
        id,
        kind: "building",
        parent: null,
        transform: identity(),
        model: null,
        space: id,
      },
    ],
    spaces: [{ id, kind: "building", parent: null, cells: [] }],
    boundaries: [],
    openings: [],
    connectors: [],
    surfaces: [],
    walkable: [],
  };
}
