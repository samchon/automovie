import type { IAutoMovieFluidDomain } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { site } from "./site";

/** A 2 x 2 lattice whose last cell, (1, 1), is solid. */
const pond: IAutoMovieFluidDomain = {
  version: 1,
  id: "pond",
  units: "meter",
  grid: { columns: 2, rows: 2, cellX: 1, cellZ: 1, origin: { x: 0, y: 0, z: 0 } },
  solver: {
    fixedStepDuration: 0.1,
    gravity: 10,
    drag: 0,
    dryDepth: 0,
    referenceDepth: 1,
    maxSteps: 10,
  },
  boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
  bed: [0, 0, 0, 0],
  depth: [1, 1, 1, 0],
  solid: [false, false, false, true],
  sources: [],
  drains: [],
  sprays: [],
};

test("admits an in-grid open cell", () => {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  site(out, "$input.sources[0]", pond, 1, 0);
  assert.deepEqual(out.items, []);
});

test("refuses each out-of-grid coordinate without reading solidity", () => {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  site(out, "$s", pond, 2, -1);
  assert.deepEqual(
    out.items.map((item) => [item.path, item.expected]),
    [
      ["$s.column", "cell column must be an integer within [0, 1]"],
      ["$s.row", "cell row must be an integer within [0, 1]"],
    ],
  );
});

test("refuses a solid in-grid cell at the site's own path", () => {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  site(out, "$s", pond, 1, 1);
  assert.deepEqual(out.items, [
    {
      kind: "type",
      path: "$s",
      expected: "cell (1, 1) is solid and cannot host a declared source, drain, or spray",
      value: { column: 1, row: 1 },
      severity: "error",
    },
  ]);
});
