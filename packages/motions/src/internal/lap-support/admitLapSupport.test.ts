import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitLapSupport } from "./admitLapSupport";

describe("admitLapSupport", (): void => {
  // sin 30° = 1/2: a 0.5 m thigh admits a knee drop of 0.25 m.
  test("admits thighs at most 30 degrees from level", (): void => {
    for (const drop of [0, 0.1, 0.25, -0.1])
      assert.doesNotThrow((): void => admitLapSupport("b", drop, 0.5));
  });

  test("refuses steeper thighs, naming the partner", (): void => {
    assert.throws(
      (): void => admitLapSupport("b", 0.26, 0.5),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "base" &&
        error.axis === "partner" &&
        error.value === "b",
    );
  });
});
