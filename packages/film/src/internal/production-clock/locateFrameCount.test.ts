import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { locateFrameCount } from "./locateFrameCount";
import { prepareFrameClock } from "./prepareFrameClock";
import { readClock } from "./readClock";

describe("locateFrameCount", (): void => {
  test("classifies exact and interior seconds in one search instead of two", (): void => {
    const base = prepareFrameClock({ numerator: 24_000, denominator: 1001 })!;
    let secondsCalls: number = 0;
    const counted = {
      rate: base.rate,
      seconds(frame: number): number | null {
        ++secondsCalls;
        return base.seconds(frame);
      },
      frames: base.frames,
      ticksPerFrame: base.ticksPerFrame,
    };
    const exactSecond: number = base.seconds(10)!;
    const interiorSecond: number = (base.seconds(10)! + base.seconds(11)!) / 2;

    const exactHit = locateFrameCount(counted, exactSecond, "floor");
    assert.deepEqual(exactHit, { frame: 10, exact: true });

    secondsCalls = 0;
    const interiorHit = locateFrameCount(counted, interiorSecond, "floor");
    assert.deepEqual(interiorHit, { frame: 10, exact: false });
    const singleSearchCalls: number = secondsCalls;
    // One bracketed search checks ~3 boundaries rather than running two full searches.
    assert.ok(singleSearchCalls <= 6, `secondsCalls=${singleSearchCalls}`);

    // Positive control: readClock().step advances from interior and exact frames accurately.
    const clock = readClock();
    const rate = { numerator: 24_000, denominator: 1001 };
    const forward = clock.step!(interiorSecond, rate, 1);
    const backward = clock.step!(interiorSecond, rate, -1);
    assert.ok(forward.success && backward.success);
    assert.equal(forward.value, base.seconds(11));
    assert.equal(backward.value, base.seconds(10));
  });
});
