import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { displayRowBase } from "./displayRowBase";

describe("displayRowBase", () => {
  test("indexes rows instant-major, eight lanes a row", () => {
    // Two sub-samples, the root and three parts.
    const rows = {
      offsets: Float64Array.of(0, 0.5),
      order: ["hips", "spine", "head"] as const,
    };
    assert.equal(displayRowBase(rows, 0, 0, 0), 0);
    assert.equal(displayRowBase(rows, 0, 0, 3), 24);
    assert.equal(displayRowBase(rows, 0, 1, 0), 32);
    assert.equal(displayRowBase(rows, 3, 1, 2), ((3 * 2 + 1) * 4 + 2) * 8);
  });
});
