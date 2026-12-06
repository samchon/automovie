import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { positiveQuadrupedLocomotion } from "./positiveQuadrupedLocomotion";

describe("positiveQuadrupedLocomotion", (): void => {
  test("admits every positive value, the least subnormal included", (): void => {
    for (const value of [Number.MIN_VALUE, 1, Infinity])
      assert.doesNotThrow((): void => positiveQuadrupedLocomotion(value, "speed"));
  });

  test("refuses zero, negative zero and negative values on the named axis", (): void => {
    for (const value of [0, -0, -Number.MIN_VALUE, -1])
      assert.throws(
        (): void => positiveQuadrupedLocomotion(value, "speed"),
        (error: unknown): boolean =>
          error instanceof AutoMovieArchetypeRefusal && error.axis === "speed",
        String(value),
      );
  });
});
