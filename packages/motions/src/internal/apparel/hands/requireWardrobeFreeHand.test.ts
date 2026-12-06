import {
  assert,
  describe,
  test,
} from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { requireWardrobeFreeHand } from "./requireWardrobeFreeHand";

describe("requireWardrobeFreeHand", () => {
  test("admits the hand that holds nothing and refuses the one that holds a prop", () => {
    for (const side of ["left", "right"] as const) {
      assert.doesNotThrow(() => requireWardrobeFreeHand(side, undefined));
      assert.throws(
        () => requireWardrobeFreeHand(side, "cup"),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "side" &&
          error.value === side &&
          error.feasible === null &&
          error.reason === "free the hand that works the zip",
      );
    }
  });
});
