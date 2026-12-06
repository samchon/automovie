import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IBuiltRouteFloorGrid } from "./IBuiltRouteFloorGrid";
import { column } from "./column";

const GRID = { x: -1, z: 2, size: 0.5, columns: 4, rows: 3 } as IBuiltRouteFloorGrid;

void test("finds the grid column of an x coordinate, clamped to the grid", (): void => {
  assert.equal(column(GRID, -1), 0);
  assert.equal(column(GRID, -0.51), 0);
  assert.equal(column(GRID, -0.5), 1);
  assert.equal(column(GRID, 0.99), 3);
  assert.equal(column(GRID, 40), 3);
  assert.equal(column(GRID, -40), 0);
});
