import assert from "node:assert/strict";
import { test } from "vitest";

import { MOST_PIECES } from "../path-playing/MOST_PIECES";
import { reachPieces } from "./reachPieces";

test("a zero allowance cannot retry the same addition forever", (): void => {
  const size: number = 1;
  const seen: number[] = [];
  const answer: ReturnType<typeof reachPieces> = reachPieces(0, size, (allowed: number): object | number => {
    if (seen.includes(allowed)) return { repeated: true };
    seen.push(allowed);
    return MOST_PIECES + 1;
  });
  assert.equal(answer.pieces, null);
  assert.equal(seen[0], 0);
  assert.ok(seen.every((value: number, i: number): boolean => value <= size / 2 && (i === 0 || value > seen[i - 1]!)));
  assert.deepEqual(reachPieces(0, size, (): object => ({ exact: true })), {
    pieces: { exact: true }, tolerance: 0,
  });
  const coarser: ReturnType<typeof reachPieces> = reachPieces(0.001, size, (allowed: number): object | number => allowed < size / 2 ? MOST_PIECES + 1 : { fit: true });
  assert.deepEqual(coarser, { pieces: { fit: true }, tolerance: size / 2 });
});
