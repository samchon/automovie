import assert from "node:assert/strict";
import { test } from "vitest";

import type { SettledSeconds } from "./SettledSeconds";
import { settleSeconds } from "./settleSeconds";

const REST = 1e-4;

/** Settle a rule from 0 seconds on, and count how often it is asked. */
function settle(count: number, rule: (seconds: Float64Array) => readonly number[]): { readonly found: SettledSeconds<Float64Array>; readonly asked: number } {
  let asked: number = 0;
  const found: SettledSeconds<Float64Array> = settleSeconds(new Float64Array(count), [...Array(count).keys()], REST, REST, (seconds) => {
    ++asked;
    const answer: Float64Array = Float64Array.from(rule(seconds));
    return { seconds: answer, answer };
  });
  return { found, asked };
}

test("seconds from which an error grows by half in each round are found", (): void => {
  const { found, asked } = settle(1, ([second]) => [5 - 1.5 * second!]);
  assert.equal(found.type, "settled");
  assert.ok(Math.abs(found.answer[0]! - 2) <= REST);
  assert.equal(asked, 3);
});

test("an error of which nearly all comes back is found too", (): void => {
  // An error keeps 99 of 100 parts in each round, so the answer lies 100 steps ahead.
  const { found, asked } = settle(1, ([second]) => [0.99 * second! + 0.03]);
  assert.equal(found.type, "settled");
  assert.ok(Math.abs(found.answer[0]! - 3) <= REST && asked === 3);
});

test("what one correction leaves is told with the moment that misses most", (): void => {
  // The only pair is 1 and 2, and no line through two readings leads there.
  const { found, asked } = settle(2, ([a, b]) => [7 - 3 * b!, 2 * a!]);
  assert.ok(found.type === "open" && asked === 3);
  assert.ok(Math.abs(found.miss) > REST);
  assert.ok(Math.abs(found.answer[found.moment]! - found.second - found.miss) < 1e-9);
});

test("a rule that jumps over its answer stays open and tells its miss", (): void => {
  const { found } = settle(1, ([second]) => [second! < 1.5 ? 2 : 1]);
  assert.ok(found.type === "open" && found.moment === 0);
  assert.ok(Math.abs(found.second + found.miss - (found.second < 1.5 ? 2 : 1)) < 1e-9);
  assert.ok(Math.abs(found.miss) >= 0.5);
});

test("a moment that never comes still never comes after the correction of another one", (): void => {
  const asked: number[] = [];
  const found = settleSeconds(Float64Array.of(0, Infinity), [0], REST, REST, (seconds) => {
    asked.push(seconds[1]!);
    const answer: Float64Array = Float64Array.of(5 - 1.5 * seconds[0]!, Infinity);
    return { seconds: answer, answer };
  });
  assert.equal(found.type, "settled");
  assert.deepEqual(asked, [Infinity, Infinity, Infinity]);
});

test("a rule that needs no search is asked once", (): void => {
  const { found, asked } = settle(1, () => [0]);
  assert.ok(found.type === "settled" && asked === 1);
});
