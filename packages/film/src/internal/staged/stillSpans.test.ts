import type { IAutoMovieMotionInterval } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { stillSpans } from "./stillSpans";

test("a span is still up to the limit, and not above it", (): void => {
  const interval: IAutoMovieMotionInterval = { start: 2, end: 6 };
  function spans(speed: number): IAutoMovieMotionInterval[] {
    return stillSpans(interval, 1.5, 1 / 24, 1, (): number => speed);
  }
  assert.deepEqual(spans(1), [interval]);
  assert.deepEqual(spans(1.1), []);
});

test("a swing is no still span although it rests at some of the frames", (): void => {
  // 10 degrees at 4 Hz: at rest at every third frame.
  function speed(second: number): number {
    return Math.abs(10 * 8 * Math.PI * Math.sin(8 * Math.PI * second));
  }
  assert.deepEqual(stillSpans({ start: 0, end: 3 }, 1.5, 1 / 24, 2, speed), []);
});

test("only a rest of the asked length is given, to one frame at each end", (): void => {
  // Still from 1 s to 4 s, else 1 m/s.
  function speed(second: number): number {
    return second >= 1 && second <= 4 ? 0 : 1;
  }
  const [span, ...others]: IAutoMovieMotionInterval[] = stillSpans({ start: 0, end: 5 }, 1.5, 0.07, 0.1, speed);
  assert.ok(span && !others.length);
  assert.ok(span.start >= 1 && span.start <= 1.07 && span.end <= 4 && span.end >= 3.93);
  assert.deepEqual(stillSpans({ start: 0, end: 5 }, 3.1, 0.07, 0.1, speed), []);
});
