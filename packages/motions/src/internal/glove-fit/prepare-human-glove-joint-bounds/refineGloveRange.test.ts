import assert from "node:assert/strict";
import { test } from "vitest";

import { refineGloveRange } from "./refineGloveRange";

test("covers both sides with certified spans, never with point tests alone", (): void => {
  const spans: number[][] = [];
  function bound(start: number, end: number): boolean {
    if (start === end) return true;
    if (end - start > (start < 0.5 ? 0.5 : 0.25)) return false;
    spans.push([start, end]);
    return true;
  }
  assert.ok(refineGloveRange(bound, 0, 1));
  assert.deepEqual(spans, [[0, 0.5], [0.5, 0.75], [0.75, 1]]);
  const pointsOnly: typeof bound = (start: number, end: number): boolean => start === end;
  assert.equal(refineGloveRange(pointsOnly, 0, 1), false);
  assert.equal(refineGloveRange(pointsOnly, 1, 1 + Number.EPSILON), false);
});

test("rejects an actual joint violation even at a later interior subdivision", (): void => {
  for (const invalid of [0, 0.75, 1]) {
    const valid: boolean = refineGloveRange(
      (start: number, end: number): boolean => invalid < start || end < invalid,
      0, 1,
    );
    assert.equal(valid, false);
  }
});
