import assert from "node:assert/strict";
import { test } from "vitest";

import { freeSpans } from "./freeSpans";

function key(second: number, free: boolean): { second: number; free: boolean } {
  return { second, free };
}

test("a free posture frees the way to it and from it, and what meets joins", () => {
  assert.deepEqual(freeSpans([key(0, false), key(1, false), key(2, true), key(3, false), key(4, false)]), [{ start: 1, end: 3 }]);
  assert.deepEqual(freeSpans([key(0, true), key(1, false), key(2, false), key(3, true)]), [{ start: 0, end: 1 }, { start: 2, end: 3 }]);
  assert.deepEqual(freeSpans([key(0, false), key(1, false)]), []);
  assert.deepEqual(freeSpans([key(0, false), key(1, true), key(2, false)], [{ start: 2, end: 2.5 }]), [{ start: 0, end: 2.5 }]);
});
