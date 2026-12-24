import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { seenSeconds } from "./seenSeconds";

describe("seenSeconds", (): void => {
  test("holds every picture at 24, 30 and 60 a second, both ends and the knots inside", (): void => {
    const interval = { start: 0.31, end: 1.234 };
    const seconds = seenSeconds(interval, [0.1, 0.5001, 2]);
    assert.deepEqual([seconds[0], seconds.at(-1)], [0.31, 1.234]);
    assert.ok(seconds.includes(0.5001) && !seconds.includes(0.1));
    assert.ok(seconds.every((one, index) => index === 0 || one > seconds[index - 1]!));
    for (const rate of [24, 30, 60])
      for (let frame: number = Math.ceil(interval.start * rate); frame < interval.end * rate; ++frame)
        assert.ok(seconds.some((one) => Math.abs(one - frame / rate) < 1e-9), `${frame} at ${rate}`);
  });

  test("a single second is read once", (): void => {
    assert.deepEqual(seenSeconds({ start: 2, end: 2 }, []), [2]);
  });
});
