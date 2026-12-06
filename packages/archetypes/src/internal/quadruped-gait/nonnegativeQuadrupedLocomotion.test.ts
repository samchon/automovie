import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { nonnegativeQuadrupedLocomotion } from "./nonnegativeQuadrupedLocomotion";

describe("nonnegativeQuadrupedLocomotion", (): void => {
  test("admits zero, negative zero and positive values", (): void => {
    for (const value of [0, -0, Number.MIN_VALUE, 2])
      assert.doesNotThrow((): void => nonnegativeQuadrupedLocomotion(value, "bob"));
  });

  test("refuses the least negative value on the named axis", (): void => {
    assert.throws(
      (): void => nonnegativeQuadrupedLocomotion(-Number.MIN_VALUE, "bob"),
      (error: unknown): boolean =>
        error instanceof AutoMovieArchetypeRefusal && error.axis === "bob",
    );
  });
});
