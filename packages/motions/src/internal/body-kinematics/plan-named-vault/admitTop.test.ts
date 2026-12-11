import assert from "node:assert/strict";
import { test } from "vitest";

import { admitTop } from "./admitTop";
import { isHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

test("admits a top ahead within the hip height and up to half its height", () => {
  for (const top of [
    { near: 0.4, height: 0.3 },
    { near: 1, height: 0.5 },
  ])
    assert.doesNotThrow(() => admitTop(top, 1, "vault"));
});

test("refuses a top behind, beyond the hip height, flush or above half the hip", () => {
  for (const top of [
    { near: 0, height: 0.3 },
    { near: 1.01, height: 0.3 },
    { near: 0.4, height: 0 },
    { near: 0.4, height: 0.51 },
  ])
    assert.throws(
      () => admitTop(top, 1, "vault"),
      (error: unknown): boolean => isHumanMotionAbort(error),
      JSON.stringify(top),
    );
});
