import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { standardizeSeries } from "./standardizeSeries";

describe("standardizeSeries", (): void => {
  test("centres and scales to unit population variance", (): void => {
    const z: Float64Array = standardizeSeries([1, 2, 3])!;
    const s: number = Math.sqrt(1.5);
    assert.ok(Math.abs(z[0]! + s) < 1e-12 && Math.abs(z[1]!) < 1e-12 && Math.abs(z[2]! - s) < 1e-12);
  });

  test("leaves out what is no value and keeps its place", (): void => {
    const [first, gap, last]: Float64Array = standardizeSeries([1, null, 3])!;
    assert.ok(Math.abs(first! + 1) < 1e-12 && Math.abs(last! - 1) < 1e-12);
    assert.ok(Number.isNaN(gap));
    for (const series of [[], [null, null], [null, 5, 5]]) assert.equal(standardizeSeries(series), null);
  });

  test("refuses a series without variance", (): void => {
    assert.equal(standardizeSeries([0.25, 0.25, 0.25]), null);
    assert.equal(standardizeSeries([7]), null);
  });
});
