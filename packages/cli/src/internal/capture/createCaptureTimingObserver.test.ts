import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { createCaptureTimingObserver } from "./createCaptureTimingObserver";

describe("createCaptureTimingObserver", () => {
  test("writes each activity as one JSON line timed from the observer's creation", () => {
    const lines: string[] = [];
    const clock: number[] = [100, 112.5, 340];
    let at: number = 0;
    const observe = createCaptureTimingObserver(
      (text: string): void => {
        lines.push(text);
      },
      (): number => clock[at++] ?? Infinity,
    );
    assert.deepEqual(lines, []);

    observe({ type: "requested", stage: "vite-build" });
    observe({ type: "acknowledged", stage: "vite-build", elapsedMilliseconds: 227 });
    assert.deepEqual(lines, [
      'capture timing {"type":"requested","stage":"vite-build","sinceStartMilliseconds":12.5}\n',
      'capture timing {"type":"acknowledged","stage":"vite-build","elapsedMilliseconds":227,"sinceStartMilliseconds":240}\n',
    ]);
  });
});
