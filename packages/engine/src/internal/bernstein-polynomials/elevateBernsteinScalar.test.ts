import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { elevateBernsteinScalar } from "./elevateBernsteinScalar";

describe("elevateBernsteinScalar", () => {
  test("rewrites t and a constant at a higher degree", () => {
    // t = (1/2) B_1^2 + B_2^2; 1 = B_0^2 + B_1^2 + B_2^2.
    assert.deepEqual(elevateBernsteinScalar([0, 1], 2), [0, 0.5, 1]);
    assert.deepEqual(elevateBernsteinScalar([1], 2), [1, 1, 1]);
  });

  test("rewrites t^2 at degree three as [0, 0, 1/3, 1]", () => {
    const out: number[] = elevateBernsteinScalar([0, 0, 1], 3);
    assert.deepEqual([out[0], out[1], out[3]], [0, 0, 1]);
    assert.ok(Math.abs(out[2]! - 1 / 3) <= Number.EPSILON);
  });

  test("keeps the same degree unchanged", () => {
    assert.deepEqual(elevateBernsteinScalar([4, 5], 1), [4, 5]);
  });

  test("rejects a degree reduction", () => {
    assert.throws(
      () => elevateBernsteinScalar([0, 0, 1], 1),
      /Degree reduction is not an elevation/,
    );
  });
});
