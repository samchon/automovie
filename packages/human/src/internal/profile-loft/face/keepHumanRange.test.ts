import assert from "node:assert/strict";

import { test } from "vitest";

import { keepHumanRange } from "./keepHumanRange";

const EXACT: number = 1e-4;

test.each([1, -1])("a bent condition of sign %i is limited inside its room in a few readings", (sign) => {
  let reads = 0;
  // It crosses zero at 1.1, on a curve as bent as the way back of a cheek.
  const room = (part: number): number => {
    ++reads;
    return sign * (part - 1.1) * (20 + 3 * part);
  };
  const kept = keepHumanRange(room, [0.4, 1.6], EXACT)!;
  // Halving 1.2 down to a millionth took 23 readings. A chord follows this curve.
  assert.ok(reads <= 8, String(reads));
  const limit = sign > 0 ? kept[0] : kept[1];
  assert.ok(room(limit) >= 0 && Math.abs(limit - 1.1) <= 2 * EXACT, String(kept));
  assert.equal(sign > 0 ? kept[1] : kept[0], sign > 0 ? 1.6 : 0.4);
});

test("a condition with room at both ends keeps the range, and one with none keeps nothing", () => {
  assert.deepEqual(keepHumanRange(() => 0, [0.4, 1.6], EXACT), [0.4, 1.6]);
  assert.equal(keepHumanRange(() => -1, [0.4, 1.6], EXACT), undefined);
});
