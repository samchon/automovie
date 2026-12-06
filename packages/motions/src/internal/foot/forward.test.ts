import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { forward } from "./forward";

describe("forward", (): void => {
  test("admits a window that ends after its start", (): void => {
    assert.doesNotThrow((): void => forward("lifted", 0.25, 0.25 + 1e-9));
  });

  test("refuses a window that ends at or before its start, on the ending instant", (): void => {
    for (const end of [0.25, 0.1])
      assert.throws(
        (): void => forward("lifted", 0.25, end),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter",
      );
  });
});
