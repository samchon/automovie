import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

import { slideAtRest } from "./slideAtRest";

describe("slideAtRest", () => {
  test("plans a slide that rests from its start", () => {
    const at = (): IAutoMovieMotionFrameSample => ({}) as IAutoMovieMotionFrameSample;
    assert.deepEqual(slideAtRest(1.5, at), {
      success: true,
      value: {
        start: 1.5,
        end: 1.5,
        instants: [{ time: 1.5, label: "rest" }],
        rest: 1.5,
        at,
      },
    });
  });
});
