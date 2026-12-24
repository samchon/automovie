import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { clampInertialDuration } from "./clampInertialDuration";

test("an offset that already closes ends before it would cross zero", () => {
  assert.ok(nclose(clampInertialDuration(1, -12, 0.8), 5 / 12, 1e-15));
  assert.equal(clampInertialDuration(1, -12, 0.2), 0.2);
  assert.equal(clampInertialDuration(1, 12, 0.8), 0.8);
});
