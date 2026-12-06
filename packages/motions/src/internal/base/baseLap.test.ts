import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { baseLap } from "./baseLap";

describe("baseLap", () => {
  test("refuses a body entered lying before preparing anything, offering only a standing base", () => {
    const context = { entry: { base: { kind: "lying" } } } as unknown as IAutoMovieMotionHumanActionContext;
    assert.throws(
      () => baseLap(context, {} as Parameters<typeof baseLap>[1]),
      (error: unknown) =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "base" &&
        error.axis === "base" &&
        error.value === "lying" &&
        JSON.stringify(error.feasible) === JSON.stringify({ kind: "alternatives", values: ["standing"] }),
    );
  });
});
