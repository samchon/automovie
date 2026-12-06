import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltSpace,
  IAutoMovieFluidDomain,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { strayCell } from "./strayCell";

/** The box x in [x0, x1], y in [0, 1], z in [0, 2] as one half-space cell. */
function room(id: string, parent: string | null, x0: number, x1: number): IAutoMovieBuiltSpace {
  return {
    id,
    kind: "room",
    parent,
    cells: [
      {
        id,
        planes: [
          { normal: { x: 1, y: 0, z: 0 }, offset: x1 },
          { normal: { x: -1, y: 0, z: 0 }, offset: -x0 },
          { normal: { x: 0, y: 1, z: 0 }, offset: 1 },
          { normal: { x: 0, y: -1, z: 0 }, offset: 0 },
          { normal: { x: 0, y: 0, z: 1 }, offset: 2 },
          { normal: { x: 0, y: 0, z: -1 }, offset: 0 },
        ],
      },
    ],
  };
}

/** A basin [0, 2] with a niche [2, 3] inside it and an unrelated yard [3, 4]. */
const house: IAutoMovieBuiltEnvironment = {
  version: 1,
  id: "house",
  units: "meter",
  buildings: [],
  models: [],
  modelReferences: [],
  elements: [],
  spaces: [room("basin", null, 0, 2), room("niche", "basin", 2, 3), room("yard", null, 3, 4)],
  boundaries: [],
  openings: [],
  connectors: [],
  surfaces: [],
  walkable: [],
};

/** Columns of unit cells from x = 0 in one 2 m row, over the given bed. */
function lattice(bed: number[]): IAutoMovieFluidDomain {
  return {
    version: 1,
    id: "pool",
    units: "meter",
    grid: { columns: bed.length, rows: 1, cellX: 1, cellZ: 2, origin: { x: 0, y: 0, z: 0 } },
    solver: {
      fixedStepDuration: 0.1,
      gravity: 10,
      drag: 0,
      dryDepth: 0,
      referenceDepth: 1,
      maxSteps: 10,
    },
    boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
    bed,
    depth: bed.map(() => 0),
    solid: bed.map(() => false),
    sources: [],
    drains: [],
    sprays: [],
  };
}

test("accepts every bed centre inside the basin or a descendant", () => {
  // Centres at x = 0.5, 1.5, 2.5; the third stands in the niche.
  assert.equal(strayCell({ environment: house, space: "basin", domain: lattice([0, 0, 0]) }), null);
});

test("returns the first bed centre outside the subtree in row-major order", () => {
  assert.deepEqual(
    strayCell({ environment: house, space: "basin", domain: lattice([0, 0, 0, 0]) }),
    { x: 3.5, y: 0, z: 1 },
  );
  assert.deepEqual(
    strayCell({ environment: house, space: "niche", domain: lattice([0]) }),
    { x: 0.5, y: 0, z: 1 },
  );
});

test("measures the authored bed height, not the water", () => {
  assert.deepEqual(
    strayCell({ environment: house, space: "basin", domain: lattice([0, 2]) }),
    { x: 1.5, y: 2, z: 1 },
  );
});
