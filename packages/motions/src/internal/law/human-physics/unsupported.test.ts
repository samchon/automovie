import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { unsupported } from "./unsupported";

describe("unsupported", () => {
  test("refuses the balancing part as a parameter with its reason", () => {
    assert.throws(
      () => unsupported("trunk", "a crawl balances over its hips"),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "balance.by" &&
        error.value === "trunk" &&
        error.feasible === null &&
        error.reason === "a crawl balances over its hips" &&
        error.fix === "choose a supported balancing part or omit balance",
    );
  });
});
