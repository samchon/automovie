import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { readsOwnFrame } from "./readsOwnFrame";

describe("readsOwnFrame", () => {
  test("reads a patch on a person target as that subject's body", () => {
    const laid: IAutoMovieMotionFrameTarget = {
      type: "surfacePatch",
      of: {
        kind: "person",
        subject: "b",
        region: "abdomen",
        tangent: { up: 0.03, out: 0.04 },
      },
      placement: { type: "offset", up: 0, out: 0 },
    };
    assert.equal(readsOwnFrame(laid, "a"), false);
    assert.equal(readsOwnFrame(laid, "b"), true);
  });
});
