import assert from "node:assert/strict";
import { test } from "vitest";

import { absentSpans } from "./absentSpans";

test("a body is absent before, between and after the times of its existence", (): void => {
  const exists = [{ start: 1, end: 2 }, { start: 3, end: 5 }];
  assert.deepEqual(absentSpans(exists, { start: 0, end: 6 }),
    [{ start: 0, end: 1 }, { start: 2, end: 3 }, { start: 5, end: 6 }]);
  assert.deepEqual(absentSpans(exists, { start: 3, end: 5 }), []);
  assert.deepEqual(absentSpans(exists, { start: 3.5, end: 5.5 }), [{ start: 5, end: 5.5 }]);
  assert.deepEqual(absentSpans([], { start: 3, end: 5 }), [{ start: 3, end: 5 }]);
});
