import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { travel } from "./travel";

describe("travel", (): void => {
  // A 0.4 m thigh admits a shift of 0.35 · 0.4 = 0.14 m either way.
  const thigh: number = 0.4;

  test("passes a shift within the planted thigh span unchanged", (): void => {
    for (const by of [0, 0.1, -0.1, 0.13, -0.13]) assert.equal(travel(thigh, by), by);
  });

  test("refuses a shift beyond the span with its feasible range", (): void => {
    for (const by of [0.15, -0.15])
      assert.throws(
        (): number => travel(thigh, by),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.axis === "by" &&
          error.value === by &&
          error.feasible?.kind === "range" &&
          error.feasible.minimum !== null &&
          error.feasible.maximum !== null &&
          Math.abs(error.feasible.minimum + 0.14) < 1e-15 &&
          Math.abs(error.feasible.maximum - 0.14) < 1e-15,
      );
  });
});
