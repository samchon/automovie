import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { baseDip } from "./baseDip";

describe("baseDip", () => {
  test("refuses a body entered seated before preparing anything, offering only a standing base", () => {
    const context = { entry: { base: { kind: "seated" } } } as unknown as IAutoMovieMotionHumanActionContext;
    assert.throws(
      () => baseDip(context, {} as Parameters<typeof baseDip>[1]),
      (error: unknown) =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "base" &&
        error.axis === "base" &&
        error.value === "seated" &&
        JSON.stringify(error.feasible) === JSON.stringify({ kind: "alternatives", values: ["standing"] }),
    );
  });
});
