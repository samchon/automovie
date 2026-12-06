import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { standardizeSeries } from "./standardizeSeries";

describe("standardizeSeries", (): void => {
  test("centres and scales to unit population variance", (): void => {
    const z: Float64Array = standardizeSeries([1, 2, 3])!;
    const s: number = Math.sqrt(1.5);
    assert.ok(Math.abs(z[0]! + s) < 1e-12 && Math.abs(z[1]!) < 1e-12 && Math.abs(z[2]! - s) < 1e-12);
  });

  test("refuses a series without variance", (): void => {
    assert.equal(standardizeSeries([0.25, 0.25, 0.25]), null);
    assert.equal(standardizeSeries([7]), null);
  });
});
