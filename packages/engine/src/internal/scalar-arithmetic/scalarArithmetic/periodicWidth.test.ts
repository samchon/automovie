import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { periodicWidth } from "./periodicWidth";

describe("periodicWidth", () => {
  test("reads each interval's width, the last wrapping to the first", () => {
    const xs: number[] = [10, 100, 350];
    assert.deepStrictEqual(
      [0, 1, 2].map((k) => periodicWidth(xs, xs.length, 360, k)),
      [90, 250, 20],
    );
  });
});
