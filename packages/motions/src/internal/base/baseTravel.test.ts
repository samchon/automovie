import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { baseTravel } from "./baseTravel";

describe("baseTravel", () => {
  test("refuses a body entered kneeling before preparing anything, offering only a standing base", () => {
    const context = { entry: { base: { kind: "kneeling" } } } as unknown as IAutoMovieMotionHumanActionContext;
    assert.throws(
      () => baseTravel(context, {} as Parameters<typeof baseTravel>[1]),
      (error: unknown) =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "base" &&
        error.axis === "base" &&
        error.value === "kneeling" &&
        JSON.stringify(error.feasible) === JSON.stringify({ kind: "alternatives", values: ["standing"] }),
    );
  });
});
