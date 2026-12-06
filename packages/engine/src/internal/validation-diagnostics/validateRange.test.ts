import type { IAutoMovieConstraintViolation } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateRange } from "./validateRange";

function check(
  value: number,
  min: number,
  max: number,
  inclusiveMin?: boolean,
  inclusiveMax?: boolean,
): string[] {
  const violations: IAutoMovieConstraintViolation[] = [];
  validateRange(value, "$v", min, max, "gain", violations, inclusiveMin, inclusiveMax);
  return violations.map(({ expected }) => expected);
}

describe("validateRange", (): void => {
  test("closed bounds admit both endpoints", (): void => {
    assert.deepEqual(check(0, 0, 1), []);
    assert.deepEqual(check(1, 0, 1), []);
    assert.deepEqual(check(1.5, 0, 1), ["gain must be within [0, 1], but was 1.5"]);
  });

  test("open bounds refuse their endpoints and say so", (): void => {
    assert.deepEqual(check(0, 0, 1, false), ["gain must be within (0, 1], but was 0"]);
    assert.deepEqual(check(1, 0, 1, true, false), ["gain must be within [0, 1), but was 1"]);
  });

  test("an infinite upper bound states only the lower bound", (): void => {
    assert.deepEqual(check(1e300, 0, Infinity), []);
    assert.deepEqual(check(-1, 0, Infinity), ["gain must be >= 0, but was -1"]);
    assert.deepEqual(check(0, 0, Infinity, false), ["gain must be > 0, but was 0"]);
  });

  test("a finding is one range violation at the path with the value", (): void => {
    const violations: IAutoMovieConstraintViolation[] = [];
    validateRange(-2, "$v", -1, 1, "gain", violations);
    assert.deepEqual(violations, [
      {
        kind: "range",
        path: "$v",
        expected: "gain must be within [-1, 1], but was -2",
        value: -2,
        severity: "error",
      },
    ]);
  });
});
