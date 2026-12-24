import assert from "node:assert/strict";
import { nclose, ulps } from "@automovie/config";
import { describe, test } from "vitest";

import type { IImprintColumn } from "./IImprintColumn";
import { createImprintColumns } from "./createImprintColumns";
import { slideImprint } from "./slideImprint";

const free = (): boolean => false;

describe("slideImprint", () => {
  test("lays a pillar down to the stated steepness and keeps its volume", () => {
    const columns = createImprintColumns((): number => 0, 1);
    const pillar: IImprintColumn = columns(0, 0);
    pillar.height = 3;
    const moved = slideImprint(columns, new Set([pillar]), free, 0.5, 0.01);
    const sum: number = [...moved].reduce((all: number, { height }): number => all + height, 0);
    assert.ok(nclose(sum, 3, ulps(3, 10_000)), `${sum}`);
    for (const { x, z, height } of moved)
      for (const [i, j] of [[x + 1, z], [x, z + 1], [x - 1, z], [x, z - 1]] as const)
        assert.ok(Math.abs(height - columns(i, j).height) <= 0.51);
    // The four sides are alike.
    assert.ok(nclose(columns(1, 0).height, columns(0, -1).height, ulps(3, 10_000)));
  });

  test("leaves ground as steep as it stood before", () => {
    const columns = createImprintColumns((x: number): number => 2 * x, 1);
    assert.equal(slideImprint(columns, new Set([columns(0, 0)]), free, 0.5, 0.01).size, 0);
    // A heap on the slope slides down it and not up.
    const heap: IImprintColumn = columns(0, 0);
    heap.height = 1;
    slideImprint(columns, new Set([heap]), free, 0.5, 0.01);
    assert.ok(columns(-1, 0).height > -2);
    assert.equal(columns(1, 0).height, 2);
  });

  test("moves nothing over the border of a pressed column", () => {
    const columns = createImprintColumns((): number => 0, 1);
    const hole: IImprintColumn = columns(0, 0);
    hole.height = -3;
    const only = (column: IImprintColumn): boolean => column === hole;
    assert.equal(slideImprint(columns, new Set([hole, columns(1, 0)]), only, 0.5, 0.01).size, 0);
    assert.ok(slideImprint(columns, new Set([hole]), free, 0.5, 0.01).size > 0);
  });

  test("lets a wall stand without a limit", () => {
    const columns = createImprintColumns((): number => 0, 1);
    const pillar: IImprintColumn = columns(0, 0);
    pillar.height = 3;
    assert.equal(slideImprint(columns, new Set([pillar]), free, Infinity, 0.01).size, 0);
  });
});
