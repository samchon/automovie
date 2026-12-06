import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { baseNestle } from "./baseNestle";

describe("baseNestle", () => {
  test("refuses a body entered standing before preparing anything, offering only a lying base", () => {
    const context = { entry: { base: { kind: "standing" } } } as unknown as IAutoMovieMotionHumanActionContext;
    assert.throws(
      () => baseNestle(context, {} as Parameters<typeof baseNestle>[1]),
      (error: unknown) =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "base" &&
        error.axis === "base" &&
        error.value === "standing" &&
        JSON.stringify(error.feasible) === JSON.stringify({ kind: "alternatives", values: ["lying"] }),
    );
  });
});
