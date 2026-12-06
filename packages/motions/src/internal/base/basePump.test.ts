import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { basePump } from "./basePump";

describe("basePump", () => {
  test("refuses a body entered standing before preparing anything, offering only a seated base", () => {
    const context = { entry: { base: { kind: "standing" } } } as unknown as IAutoMovieMotionHumanActionContext;
    assert.throws(
      () => basePump(context, {} as Parameters<typeof basePump>[1]),
      (error: unknown) =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "base" &&
        error.axis === "base" &&
        error.value === "standing" &&
        JSON.stringify(error.feasible) === JSON.stringify({ kind: "alternatives", values: ["seated"] }),
    );
  });
});
