import {
  assert,
  describe,
  test,
} from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { requireWardrobeSleeveMount } from "./requireWardrobeSleeveMount";

describe("requireWardrobeSleeveMount", () => {
  test("admits a jacket seated within 0.12 m of the collar and refuses one beyond", () => {
    for (const distance of [0, 0.05, 0.12])
      assert.doesNotThrow(() => requireWardrobeSleeveMount("jacket", distance));
    // The next double past the bound (one ulp, 2^-56, in [1/16, 1/8)), then a
    // jacket hung clear of the wearer.
    for (const distance of [0.12 + Number.EPSILON / 16, 0.4])
      assert.throws(
        () => requireWardrobeSleeveMount("jacket", distance),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "prop" &&
          error.value === "jacket" &&
          error.reason ===
            "the jacket must be seated on the performer before threading this sleeve",
      );
  });
});
