import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { finite } from "./finite";

describe("finite", () => {
  test("accepts a frame whose rows each hold three components", () => {
    assert.equal(finite({ origin: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] }), true);
  });

  test("rejects a frame with a short or long row", () => {
    assert.equal(finite({ origin: [0, 1, 0], u: [1, 0] as unknown as [number, number, number], v: [0, 0, 1] }), false);
    assert.equal(
      finite({ origin: [0, 1, 0, 0] as unknown as [number, number, number], u: [1, 0, 0], v: [0, 0, 1] }),
      false,
    );
  });
});
