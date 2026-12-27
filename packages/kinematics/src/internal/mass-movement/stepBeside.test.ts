import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { stepBeside } from "./stepBeside";

const STEP: number = 1 / 120;

describe("The step beside a second", (): void => {
  test("two seconds that lie one step apart share the reading between them", (): void => {
    for (let step: number = 1; step < 7200; ++step) {
      const one = stepBeside({ start: 0, end: 61 }, step * STEP);
      assert.deepEqual(one, { start: step * STEP, end: (step + 1) * STEP });
    }
  });

  test("it stays within its part and has a length wherever the part has one", (): void => {
    for (const part of [{ start: 0.3, end: 1.7 }, { start: 5 * STEP - 1e-9, end: 5 * STEP + 1e-9 }, { start: 2, end: 2 + 4e-6 }])
      for (const share of [0, 1e-7, 0.3, 0.5, 0.8, 1]) {
        const second: number = share === 1 ? part.end : part.start + share * (part.end - part.start);
        const { start, end } = stepBeside(part, second);
        assert.ok(start >= part.start && end <= part.end && (start === second || end === second));
        assert.ok(end - start >= Math.min(STEP, part.end - part.start) / 2 - 1e-12);
        assert.ok(end - start <= 1.5 * STEP + 1e-12);
      }
  });
});

test("the two representable neighbours of a half step choose opposite grid ends", (): void => {
  // 1/16 second is exactly 7.5 steps. Its predecessor is in the next smaller binade.
  const middle: number = 1 / 16;
  const left: number = middle - Number.EPSILON / 32;
  const right: number = middle + Number.EPSILON / 16;
  const part = { start: 0, end: 1 };
  for (const second of [left, middle, right]) {
    assert.deepEqual(stepBeside(part, second), { start: second, end: (second > middle ? 9 : 8) * STEP });
    assert.deepEqual(stepBeside({ start: 0, end: second }, second),
      { start: (second < middle ? 6 : 7) * STEP, end: second });
  }
  const short = { start: middle - 1 / 512, end: middle + 1 / 512 };
  assert.deepEqual(stepBeside(short, middle), { start: middle, end: short.end });
  assert.deepEqual(stepBeside(short, left), { start: left, end: short.end });
  assert.deepEqual(stepBeside(short, right), { start: short.start, end: right });
  assert.deepEqual(stepBeside(short, short.start), short);
  assert.deepEqual(stepBeside(short, short.end), short);
});
