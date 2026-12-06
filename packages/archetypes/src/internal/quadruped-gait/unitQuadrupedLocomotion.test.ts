import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { unitQuadrupedLocomotion } from "./unitQuadrupedLocomotion";

describe("unitQuadrupedLocomotion", (): void => {
  test("admits both closed ends of the unit interval", (): void => {
    for (const value of [0, 0.5, 1])
      assert.doesNotThrow((): void => unitQuadrupedLocomotion(value, "follow"));
  });

  test("refuses values just outside either end", (): void => {
    for (const value of [-Number.MIN_VALUE, 1 + Number.EPSILON])
      assert.throws(
        (): void => unitQuadrupedLocomotion(value, "follow"),
        (error: unknown): boolean =>
          error instanceof AutoMovieArchetypeRefusal && error.axis === "follow",
        String(value),
      );
  });
});
