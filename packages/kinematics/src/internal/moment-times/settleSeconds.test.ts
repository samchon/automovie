import assert from "node:assert/strict";
import { test } from "vitest";

import type { SettledSeconds } from "./SettledSeconds";
import { settleSeconds } from "./settleSeconds";

const REST = 1e-4;

/** Settle a rule from 0 seconds on, and count how often it is asked. */
function settle(count: number, rule: (seconds: Float64Array) => readonly number[] | null): { readonly found: SettledSeconds<Float64Array | null>; readonly asked: number } {
  let asked: number = 0;
  const found: SettledSeconds<Float64Array | null> = settleSeconds(new Float64Array(count), [...Array(count).keys()], REST, (seconds) => {
    ++asked;
    const after: readonly number[] | null = rule(seconds);
    const answer: Float64Array | null = after === null ? null : Float64Array.from(after);
    return { seconds: answer, answer };
  });
  return { found, asked };
}

test("seconds from which an error grows by half in each round are found", (): void => {
  const { found, asked } = settle(1, ([second]) => [5 - 1.5 * second!]);
  assert.equal(found.type, "settled");
  assert.ok(Math.abs(found.answer![0]! - 2) <= REST);
  assert.ok(asked <= 4, `${asked}`);
});

test("two seconds that throw each other to and fro are found together", (): void => {
  // Both follow from the other one: the only pair is 1 and 2, and each error comes back sixfold after two rounds.
  const { found, asked } = settle(2, ([a, b]) => [7 - 3 * b!, 2 * a!]);
  assert.equal(found.type, "settled");
  assert.ok(Math.abs(found.answer![0]! - 1) <= REST && Math.abs(found.answer![1]! - 2) <= REST);
  assert.ok(asked <= 6, `${asked}`);
});

test("what is left decides the end, and not the last step", (): void => {
  // An error keeps 99 of 100 parts in each round, so the answer lies 100 steps ahead.
  const { found } = settle(1, ([second]) => [0.99 * second! + 0.03]);
  assert.equal(found.type, "settled");
  assert.ok(Math.abs(found.answer![0]! - 3) <= REST);
});

test("a rule that jumps over its answer stays open and tells its miss", (): void => {
  const { found, asked } = settle(1, ([second]) => [second! < 1.5 ? 2 : 1]);
  assert.ok(found.type === "open" && found.moment === 0);
  assert.ok(Math.abs(found.second + found.miss - (found.second < 1.5 ? 2 : 1)) < 1e-9);
  assert.ok(Math.abs(found.miss) >= 0.5 && asked < 20);
});

test("seconds without an answer end the search, and one that needs no search asks once", (): void => {
  assert.equal(settle(1, () => null).found.type, "stopped");
  const { found, asked } = settle(1, () => [0]);
  assert.ok(found.type === "settled" && asked === 1);
});
