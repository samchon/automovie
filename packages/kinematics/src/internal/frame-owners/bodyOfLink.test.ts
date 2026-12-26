import assert from "node:assert/strict";
import { test } from "vitest";

import { bodyOfLink } from "./bodyOfLink";

test("a link belongs to the last body that begins at it or before it", (): void => {
  // Bodies of 2, 1, 4 and 1 links.
  const first: Int32Array = Int32Array.of(0, 2, 3, 7);
  assert.deepEqual([-1, 0, 1, 2, 3, 6, 7].map((link) => bodyOfLink(first, link)), [-1, 0, 0, 1, 2, 2, 3]);
});
