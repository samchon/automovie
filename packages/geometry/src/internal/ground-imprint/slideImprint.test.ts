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

  test("terminates instead of looping when sub-ulp transfers leave every height unchanged", () => {
    const columns = createImprintColumns((): number => 1, 1);
    const center: IImprintColumn = columns(0, 0);
    center.height = 1 - Math.pow(2, -53);
    center.free = center.height;
    let checks: number = 0;
    const boundedFree = (): boolean => {
      if (++checks > 200) throw new Error("slideImprint looped without state progress");
      return false;
    };
    const moved = slideImprint(columns, new Set([center]), boundedFree, Math.tan((1e-15 * Math.PI) / 180) / Math.SQRT2, 1e-18);
    assert.equal(moved.size, 0);
    // One pass inspects center plus its 4 neighbours = 5 held checks, zero repeated identical states.
    assert.ok(checks <= 10, `expected <= 10 held checks, got ${checks}`);
  });

  test("each pass of a wide slide takes its least part from the squared heights, which bounds the passes", () => {
    const deviation: number = 0.125;
    for (const height of [16, 32]) {
      const columns = createImprintColumns((): number => 0, 1);
      const pillar: IImprintColumn = columns(0, 0);
      pillar.height = height;
      const field: IImprintColumn[] = [];
      for (let x: number = -12; x <= 12; ++x)
        for (let z: number = -12; z <= 12; ++z) field.push(columns(x, z));
      // Heights change only between two passes, so each pass shows one sum.
      const sums: number[] = [];
      const read = (): boolean => {
        const sum: number = field.reduce((all: number, column): number => all + column.height * column.height, 0);
        if (sum !== sums.at(-1)) sums.push(sum);
        return false;
      };
      const moved = slideImprint(columns, new Set([pillar]), read, 0.5, deviation);
      assert.ok([...moved].every(({ x, z }) => Math.abs(x) < 12 && Math.abs(z) < 12));
      const passes: number = sums.length - 1;
      assert.ok(passes > 8, `${passes}`);
      for (let i: number = 1; i < sums.length; ++i)
        assert.ok(sums[i - 1]! - sums[i]! >= deviation * deviation / 8 - 1e-9, `${i}`);
      assert.ok(passes <= 8 * height * height / (deviation * deviation), `${passes}`);
    }
  });

  test("checks held once per active neighbour pair and keeps held borders fixed (MX39)", () => {
    const columns = createImprintColumns((): number => 0, 1);
    const left: IImprintColumn = columns(0, 0);
    const right: IImprintColumn = columns(1, 0);
    left.height = 2;
    right.height = 0;
    const counts = new Map<IImprintColumn, number>();
    const countedFree = (col: IImprintColumn): boolean => {
      counts.set(col, (counts.get(col) ?? 0) + 1);
      return false;
    };
    // Single pass with high limit so only the first pass runs and stops immediately.
    slideImprint(columns, new Set([left, right]), countedFree, 10, 0.01);
    // Each of left and right is checked once as active column and once as the other's neighbour = 2 calls each (not 3).
    assert.equal(counts.get(left), 2);
    assert.equal(counts.get(right), 2);
  });
});
