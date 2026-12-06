import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { monotoneSecant } from "./monotoneSecant";

describe("monotoneSecant", () => {
  test("divides a segment's rise by its width", () => {
    assert.equal(monotoneSecant([0, 1, 3], [0, 2, 8], 3, 0, 0), 2);
    assert.equal(monotoneSecant([0, 1, 3], [0, 2, 8], 3, 0, 1), 3);
  });

  test("reads the wrap segment from the last knot to the next period's first", () => {
    // From x = 3, y = 8 to x = 0 + 5, y = 0: a fall of 8 over 2.
    assert.equal(monotoneSecant([0, 1, 3], [0, 2, 8], 3, 5, 2), -4);
  });
});
