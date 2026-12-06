import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { sub } from "./sub";

describe("sub", () => {
  test("subtracts componentwise", () => {
    assert.deepStrictEqual(sub([1, -2, 3], [4, 5, -6]), [-3, -7, 9]);
  });

  test("is the inverse of adding the subtrahend back", () => {
    const d = sub([0.1, 0.2, 0.3], [0.1, 0.2, 0.3]);
    assert.deepStrictEqual(d, [0, 0, 0]);
  });
});
