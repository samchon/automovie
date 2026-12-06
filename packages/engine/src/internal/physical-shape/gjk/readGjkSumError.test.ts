import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { readGjkSumError } from "./readGjkSumError";

describe("readGjkSumError", () => {
  it("returns the exact rounding error of a + b in either operand order", () => {
    for (const [a, b, value, error] of [
      [1, 2 ** -60, 1, 2 ** -60],
      [2 ** -60, 1, 1, 2 ** -60],
      [1, -(2 ** -60), 1, -(2 ** -60)],
      [2 ** 60, 1, 2 ** 60, 1],
      [1, 2, 3, 0],
      [0.1, 0.2, 0.1 + 0.2, -(2 ** -55)],
    ] as const)
      assert.equal(readGjkSumError(a, b, value), error, `${a} + ${b}`);
  });

  it("stays exact under gradual underflow", () => {
    assert.equal(readGjkSumError(Number.MIN_VALUE, 2 ** -1022, 2 ** -1022 + Number.MIN_VALUE), 0);
  });
});
