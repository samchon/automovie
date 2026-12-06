import type { IAutoMovieFluidDomain, IAutoMovieServiceNode } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { cellOf } from "./cellOf";

const DOMAIN = { id: "floor", grid: { columns: 3, rows: 2, cellX: 0.5, cellZ: 0.25, origin: { x: 1, y: 0, z: 2 } } } as IAutoMovieFluidDomain;
const at = (x: number, z: number): IAutoMovieServiceNode => ({ id: "gully", position: { x, y: 9, z } }) as IAutoMovieServiceNode;

void test("reads the lattice cell under a node's plan position", (): void => {
  assert.deepEqual(cellOf(DOMAIN, at(1, 2), "z"), { column: 0, row: 0 });
  assert.deepEqual(cellOf(DOMAIN, at(2.2, 2.3), "z"), { column: 2, row: 1 });
});

void test("refuses a node off the lattice", (): void => {
  for (const [x, z] of [
    [0.9, 2],
    [2.5, 2],
    [1, 2.5],
  ] as const)
    assert.throws(() => cellOf(DOMAIN, at(x, z), "z"), /wet zone "z" node "gully" stands off the lattice of fluid domain "floor"/);
});
