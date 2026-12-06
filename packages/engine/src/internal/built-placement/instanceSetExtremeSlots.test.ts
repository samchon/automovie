import type { IAutoMovieInstanceSetDesign } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IGridLayout } from "./IGridLayout";
import { instanceSetExtremeSlots } from "./instanceSetExtremeSlots";

const set = (count: number): IAutoMovieInstanceSetDesign => ({ count }) as unknown as IAutoMovieInstanceSetDesign;

void test("returns the hull slots of one partial grid row, centred on the columns", (): void => {
  const layout = { kind: "grid", rows: 2, columns: 5, spacing: { x: 1, z: 2 } } as unknown as IGridLayout;
  assert.deepEqual(instanceSetExtremeSlots(set(3), layout), [
    { x: -2, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
  ]);
});

void test("repeats a full lattice layer's corners at the top layer height", (): void => {
  const layout = { kind: "lattice", rows: 2, columns: 3, spacing: { x: 1, y: 3, z: 2 } } as unknown as IGridLayout;
  assert.deepEqual(instanceSetExtremeSlots(set(12), layout), [
    { x: -1, y: 0, z: 0 },
    { x: -1, y: 3, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 1, y: 3, z: 0 },
    { x: -1, y: 0, z: 2 },
    { x: -1, y: 3, z: 2 },
    { x: 1, y: 0, z: 2 },
    { x: 1, y: 3, z: 2 },
  ]);
});
