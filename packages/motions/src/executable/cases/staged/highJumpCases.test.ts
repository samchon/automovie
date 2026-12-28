import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/staging/assertNear";
import { curved } from "./highJumpCases";

test.each([4, 8])("the curved approach reads each of %i lengths once", (count) => {
  let reads = 0;
  const rows = Array.from({ length: count }, (_, index) => {
    const row = [1, index % 2 === 0 ? 0 : -90, 0.22, 0.11] as const;
    Object.defineProperty(row, 0, { get() { ++reads; return 1; } });
    return row;
  });
  const steps = curved(rows);
  assert.equal(steps.length, count);
  for (const [i, step] of steps.entries()) {
    assert.ok(step.x !== undefined);
    assertNear(step.x, -Math.floor((i + 1) / 2), "to the right", 1e-10);
    assertNear(step.z, Math.ceil((i + 1) / 2), "ahead", 1e-10);
    assert.deepEqual([step.turn, step.stands, step.flies], [rows[i]![1], 0.22, 0.11]);
  }
  assert.equal(reads, count);
  const edited = curved([...rows.slice(0, -1), [2, -90, 0.2, 0.15]]);
  assert.deepEqual(edited.slice(0, -1), steps.slice(0, -1));
  const x = edited.at(-1)?.x;
  assert.ok(x !== undefined);
  assertNear(x, -count / 2 - 1, "longer final step", 1e-10);
});
