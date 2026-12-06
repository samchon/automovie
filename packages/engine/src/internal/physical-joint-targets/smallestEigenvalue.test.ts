import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { smallestEigenvalue } from "./smallestEigenvalue";

describe("smallestEigenvalue", () => {
  it("reads a diagonal matrix's least entry and a scalar matrix's value", () => {
    close(smallestEigenvalue([[3, 0, 0], [0, 1, 0], [0, 0, 2]]), 1);
    close(smallestEigenvalue([[4, 0, 0], [0, 4, 0], [0, 0, 4]]), 4);
  });

  it("finds the least root of a coupled block", () => {
    // [[2, 1], [1, 2]] has eigenvalues 1 and 3; the decoupled 5 stays.
    close(smallestEigenvalue([[2, 1, 0], [1, 2, 0], [0, 0, 5]]), 1);
  });
});

function close(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} vs ${expected}`);
}
