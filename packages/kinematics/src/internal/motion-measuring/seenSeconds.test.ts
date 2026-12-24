import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { seenSeconds } from "./seenSeconds";

describe("seenSeconds", (): void => {
  test("holds both ends, the knots inside, the middles between them and every picture of 30 a second", (): void => {
    const interval = { start: 0.31, end: 1.234 };
    const seconds = seenSeconds(interval, [0.5001, 0.1, 0.495, 2]);
    assert.deepEqual([seconds[0], seconds.at(-1)], [0.31, 1.234]);
    assert.ok(seconds.includes(0.5001) && !seconds.includes(0.1));
    for (const wanted of [(0.31 + 0.495) / 2, (0.495 + 0.5001) / 2, (0.5001 + 1.234) / 2])
      assert.ok(seconds.some((one) => Math.abs(one - wanted) < 1e-9), `${wanted}`);
    assert.ok(seconds.every((one, index) => index === 0 || one > seconds[index - 1]!));
    for (let frame: number = Math.ceil(interval.start * 30); frame < interval.end * 30; ++frame)
      assert.ok(seconds.some((one) => Math.abs(one - frame / 30) < 1e-9), `${frame}`);
  });

  test("a single second is read once", (): void => {
    assert.deepEqual(seenSeconds({ start: 2, end: 2 }, []), [2]);
  });
});
