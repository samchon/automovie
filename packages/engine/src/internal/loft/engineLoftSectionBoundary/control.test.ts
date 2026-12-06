import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { control } from "./control";

const row: number[] = [0, 1, 2, 3, 4, 5, 6, 7];

describe("control", () => {
  test("admits three finite rows of eight entries", () => {
    assert.equal(control({ value: row, slope: row, curvature: row }), true);
  });

  test("refuses a row of another size", () => {
    assert.equal(control({ value: row, slope: row.slice(1), curvature: row }), false);
  });

  test("refuses an overflowed or undefined entry", () => {
    for (const bad of [Infinity, -Infinity, NaN]) {
      const broken: number[] = [...row];
      broken[5] = bad;
      assert.equal(control({ value: row, slope: broken, curvature: row }), false, `${bad}`);
    }
  });
});
