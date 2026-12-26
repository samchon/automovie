import assert from "node:assert/strict";
import { test } from "vitest";

import { MOST_PIECES } from "./MOST_PIECES";
import { playFinest } from "./playFinest";

test("a piece count that cannot fall never repeats an allowance", (): void => {
  // No two orientations are farther apart than a half turn.
  const limit: number = 180;
  const asked: number[] = [];
  const result: ReturnType<typeof playFinest> = playFinest((allowed: number): object | number => {
    const last: number | undefined = asked.at(-1);
    asked.push(allowed);
    // End this diagnostic even on an implementation that would repeat forever.
    if (allowed > limit || allowed === last) return { repeated: true };
    return MOST_PIECES + 1;
  }, 0.001, (): number => limit);
  assert.equal(result, null);
  assert.equal(asked.at(-1), limit);
  assert.ok(asked.every((value: number, i: number): boolean => value <= limit && (i === 0 || value > asked[i - 1]!)));
  // A writer can report the same count twice before a coarser curve fits.
  const crossed: ReturnType<typeof playFinest> = playFinest((allowed: number): object | number => {
    if (allowed > limit) return { exceeded: true };
    return allowed < 100 ? MOST_PIECES + 1 : { fits: true };
  }, 0.001, (): number => limit);
  assert.deepEqual(crossed, { answer: { fits: true }, coarse: true });
});
