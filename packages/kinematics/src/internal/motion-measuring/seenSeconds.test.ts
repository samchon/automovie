import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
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

  test("Round 2 P0 #1: keeps exact 3*FRAME_STEP when start/FRAME_STEP rounds to 3 and when midpoint lies 5e-10 away", (): void => {
    const frameStep: number = AutoMovieGeometryMotionSampling.FRAME_STEP;
    const threeFrames: number = 3 * frameStep;
    const t: number = 0.09999999999999999;
    assert.equal(Math.floor(t / frameStep), 3);
    assert.ok(threeFrames > t);

    const nearStart: readonly number[] = seenSeconds({ start: t, end: 0.15 }, []);
    assert.ok(
      nearStart.includes(threeFrames),
      `expected exact 3*FRAME_STEP (${threeFrames}) in seenSeconds([${t}, 0.15])`,
    );
    assert.ok(nearStart.every((one, i) => i === 0 || one > nearStart[i - 1]!));

    // Midpoint 5e-10 away from 3*FRAME_STEP must keep the exact film frame, never suppress it as SAME.
    const halfSpan: number = 0.01;
    const nearMid: readonly number[] = seenSeconds(
      {
        start: threeFrames - halfSpan + 1e-9,
        end: threeFrames + halfSpan,
      },
      [],
    );
    assert.ok(
      nearMid.includes(threeFrames),
      `expected exact 3*FRAME_STEP when midpoint is 5e-10 away`,
    );
    assert.ok(nearMid.every((one, i) => i === 0 || one > nearMid[i - 1]!));
  });
});
