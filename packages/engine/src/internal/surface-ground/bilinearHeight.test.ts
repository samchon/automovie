import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bilinearHeight } from "./bilinearHeight";

describe("bilinearHeight", () => {
  test("returns each corner at the cell's corners", () => {
    const corners: readonly [number, number, number, number] = [1, 2, 3, 5];
    assert.equal(bilinearHeight(corners, { index: 0, fraction: 0 }, { index: 0, fraction: 0 }), 1);
    assert.equal(bilinearHeight(corners, { index: 0, fraction: 1 }, { index: 0, fraction: 0 }), 2);
    assert.equal(bilinearHeight(corners, { index: 0, fraction: 0 }, { index: 0, fraction: 1 }), 3);
    assert.equal(bilinearHeight(corners, { index: 0, fraction: 1 }, { index: 0, fraction: 1 }), 5);
  });

  test("blends across the column, then the row", () => {
    // Near edge at 0.5: 1.5; far edge: 4; a quarter of the way to the far edge: 2.125.
    assert.equal(
      bilinearHeight([1, 2, 3, 5], { index: 0, fraction: 0.5 }, { index: 0, fraction: 0.25 }),
      2.125,
    );
  });
});
