import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IBinary64TimeGrid } from "./IBinary64TimeGrid";
import { binary64TimeGrid } from "./binary64TimeGrid";

describe("binary64TimeGrid", () => {
  const grid: IBinary64TimeGrid = binary64TimeGrid();
  const zero: bigint = 2n ** 63n;

  test("gives both zeros one index and their neighbours adjacent ones", () => {
    assert.equal(grid.index(0), zero);
    assert.equal(grid.index(-0), zero);
    assert.equal(grid.index(Number.MIN_VALUE), zero + 1n);
    assert.equal(grid.index(-Number.MIN_VALUE), zero - 1n);
  });

  test("steps one index per representable value", () => {
    assert.equal(grid.index(1 + Number.EPSILON) - grid.index(1), 1n);
    assert.ok(grid.index(-2) < grid.index(-1));
  });

  test("maps indices back to their values", () => {
    for (const t of [1.5, -1.5, Number.MAX_VALUE, -Number.MIN_VALUE])
      assert.equal(grid.time(grid.index(t)), t);
    assert.equal(grid.time(zero), 0);
  });
});
