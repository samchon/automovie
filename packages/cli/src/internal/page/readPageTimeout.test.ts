import assert from "node:assert/strict";
import { test } from "node:test";

import { verifyCapturePageBudget } from "../../../../../test/src/support/cli/verifyCapturePageBudget";
import { readPageTimeout } from "./readPageTimeout";

void test("uses a two-minute default and preserves the caller's millisecond budget", () => {
  assert.equal(readPageTimeout(undefined), 120_000);
  assert.equal(readPageTimeout("6e5"), 600_000);
  assert.equal(readPageTimeout(42_500), 42_500);
});

void test(
  "capture and video keep the draw budget out of the image request",
  verifyCapturePageBudget,
);
