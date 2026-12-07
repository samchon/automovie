import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { requireHatHand } from "./requireHatHand";

describe("requireHatHand", () => {
  test("admits an empty hand on either side", () => {
    for (const side of ["left", "right"] as const)
      assert.doesNotThrow(() => requireHatHand(side, undefined));
  });

  test("refuses a hand that holds a prop, naming the hand and the prop", () => {
    for (const [side, held] of [
      ["left", "cane"],
      ["right", "cup"],
    ] as const)
      assert.throws(
        () => requireHatHand(side, held),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "affordance" &&
          error.axis === "hand" &&
          error.value === side &&
          error.reason === `The ${side} hand already holds ${held}`,
      );
  });
});
