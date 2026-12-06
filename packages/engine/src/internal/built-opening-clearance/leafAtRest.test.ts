import type { IAutoMovieMovablePanel } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { ILeaf } from "./ILeaf";
import { leafAtRest } from "./leafAtRest";

const PANEL = { id: "leaf", element: "leaf", width: 2, height: 3 } as IAutoMovieMovablePanel;

void test("reads an upright leaf as its plan footprint and height range", (): void => {
  const leaf: ILeaf = leafAtRest([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0.5, 2, 1], PANEL);
  assert.deepEqual(
    [...leaf.polygon].sort((left, right): number => left.x - right.x),
    [
      { x: 1, y: 2 },
      { x: 3, y: 2 },
    ],
  );
  assert.equal(leaf.low, 0.5);
  assert.equal(leaf.high, 3.5);
});

void test("reads a leaf laid flat as a plan rectangle of no height", (): void => {
  // A quarter turn about +X lays the leaf's +Y height along world -Z.
  const leaf: ILeaf = leafAtRest([1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1], PANEL);
  assert.equal(leaf.polygon.length, 4);
  assert.equal(leaf.low, 0);
  assert.equal(leaf.high, 0);
});
