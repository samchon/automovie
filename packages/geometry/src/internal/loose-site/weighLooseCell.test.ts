import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILooseShape } from "./ILooseShape";
import { weighLooseCell } from "./weighLooseCell";

const rest: Float64Array = Float64Array.of(
  0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0.25, 0.25, 0,
);

function weigh(corners: number[], place: number[]): readonly number[] | null {
  const shape: ILooseShape = { rest, cells: corners, size: corners.length };
  return weighLooseCell(shape, corners, place);
}

test("a cut exactly at a corner has no other carrier in any ordering", (): void => {
  for (const cell of [[1, 4], [1, 2, 4], [2, 1, 4], [1, 2, 3, 4]]) {
    for (let start: number = 0; start < cell.length; ++start) {
      const order: number[] = [...cell.slice(start), ...cell.slice(0, start)];
      const weights: readonly number[] | null = weigh(order, [0.25, 0.25, 0]);
      assert.ok(weights);
      assert.equal(weights.length, order.length);
      for (const [i, id] of order.entries()) assert.equal(weights[i], id === 4 ? 1 : 0);
    }
  }
});

test("a corner cannot give a collapsed cell extent", (): void => {
  for (const cell of [[0, 0], [1, 0, 0], [0, 1, 2, 4]])
    assert.equal(weigh(cell, [0, 0, 0]), null);
});

test("the two sides of a corner keep even a sub-ulp share of an edge", (): void => {
  for (const x of [Number.EPSILON / 4, -Number.EPSILON / 4]) {
    const weights: readonly number[] | null = weigh([0, 1, 2], [x, 0, 0]);
    assert.ok(weights);
    assert.equal(weights[1], x);
    assert.equal(weights[2], 0);
  }
});

test("NM75.1: weighLooseCell reads each corner coordinate once with closed-form scalar solves", (): void => {
  for (const [corners, place] of [
    [[0, 1], [0.4, 0, 0]],
    [[0, 1, 2], [0.25, 0.35, 0]],
    [[0, 1, 2, 3], [0.2, 0.3, 0.25]],
  ] as const) {
    let restReads: number = 0;
    const countedRest = new Proxy(rest, {
      get(target, prop) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++restReads;
        return Reflect.get(target, prop, target);
      },
    });
    const weights = weighLooseCell(
      { rest: countedRest, cells: corners, size: corners.length },
      corners,
      place,
    );
    assert.ok(weights !== null);
    assert.equal(weights.length, corners.length);
    let sum: number = 0;
    for (const w of weights) sum += w;
    assert.ok(Math.abs(sum - 1) < 1e-12);
    assert.ok(
      restReads <= 3 * corners.length,
      `NM75.1: ${corners.length}-corner cell must read <= ${3 * corners.length} rest coords, got ${restReads}`,
    );
  }
});
