import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IBuiltRouteFloorGrid } from "./IBuiltRouteFloorGrid";
import { row } from "./row";

const GRID = { x: -1, z: 2, size: 0.5, columns: 4, rows: 3 } as IBuiltRouteFloorGrid;

void test("finds the grid row of a z coordinate, clamped to the grid", (): void => {
  assert.equal(row(GRID, 2), 0);
  assert.equal(row(GRID, 2.5), 1);
  assert.equal(row(GRID, 3.49), 2);
  assert.equal(row(GRID, 9), 2);
  assert.equal(row(GRID, 0), 0);
});
