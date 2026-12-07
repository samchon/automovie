import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanStagger } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { staggerRecovery } from "./staggerRecovery";

test("refuses a push with no positive speed as a typed parameter refusal (regression)", () => {
  // Before the fix a generic Error was thrown, which callers cannot locate.
  for (const speed of [0, -0.4]) {
    const context = { params: { speed } } as unknown as IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStagger.IParams>;
    assert.throws(
      () => staggerRecovery(context),
      (error: unknown) => error instanceof AutoMovieMotionHumanRefusal && error.axis === "speed",
      String(speed),
    );
  }
});
