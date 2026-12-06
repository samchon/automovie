import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { positiveDogRecipe } from "./positiveDogRecipe";

describe("positiveDogRecipe", (): void => {
  test("admits a positive value up to its maximum, inclusive", (): void => {
    assert.doesNotThrow((): void => positiveDogRecipe("mass", 22, "kg"));
    assert.doesNotThrow((): void =>
      positiveDogRecipe("collar.width", 0.05, "m", 0.05),
    );
  });

  test("refuses zero, a negative value and one past its maximum", (): void => {
    for (const [value, maximum] of [
      [0, undefined],
      [-1, undefined],
      [0.051, 0.05],
    ] as const)
      assert.throws(
        (): void => positiveDogRecipe("collar.width", value, "m", maximum),
        AutoMovieArchetypeRefusal,
      );
  });
});
