import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { dot } from "./dot";

describe("dot", () => {
  test("expands as a0 b0 + a1 b1 + a2 b2", () => {
    assert.strictEqual(dot([1, 2, 3], [4, -5, 6]), 12);
  });

  test("vanishes for orthogonal axes", () => {
    assert.strictEqual(dot([1, 0, 0], [0, 1, 0]), 0);
  });
});
