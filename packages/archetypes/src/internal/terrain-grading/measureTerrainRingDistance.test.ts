import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureTerrainRingDistance } from "./measureTerrainRingDistance";

const SQUARE: IAutoMoviePlanarPoint[] = [
  { x: 0, y: 0 },
  { x: 4, y: 0 },
  { x: 4, y: 4 },
  { x: 0, y: 4 },
];

test("is zero over the ring's interior", (): void => {
  assert.equal(measureTerrainRingDistance({ x: 2, y: 1 }, SQUARE), 0);
});

test("measures to the nearest edge, the closing edge included, and to a corner diagonally", (): void => {
  assert.equal(measureTerrainRingDistance({ x: 2, y: 7 }, SQUARE), 3);
  // The closing edge runs from (0, 4) back to (0, 0).
  assert.equal(measureTerrainRingDistance({ x: -1.5, y: 2 }, SQUARE), 1.5);
  assert.equal(measureTerrainRingDistance({ x: 7, y: 8 }, SQUARE), 5);
});
