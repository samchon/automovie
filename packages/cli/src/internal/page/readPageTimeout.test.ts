import assert from "node:assert/strict";
import { test } from "node:test";

import { readPageTimeout } from "./readPageTimeout";

void test("uses a two-minute default and preserves the caller's millisecond budget", () => {
  assert.equal(readPageTimeout(undefined), 120_000);
  assert.equal(readPageTimeout("1"), 1);
  assert.equal(readPageTimeout("2147483647"), 2_147_483_647);
  assert.equal(readPageTimeout("6e5"), 600_000);
  assert.equal(readPageTimeout(42_500), 42_500);
});
