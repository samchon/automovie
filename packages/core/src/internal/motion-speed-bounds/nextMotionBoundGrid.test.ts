import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { AutoMovieCoreMotionBound } from "../../geometry/intersection/AutoMovieCoreMotionBound";
import { nextMotionBoundGrid } from "./nextMotionBoundGrid";

describe("nextMotionBoundGrid", () => {
  /** A window over [0, end] moving at most `speed`, so a gap lasts gap / speed. */
  function window(end: number, speed: number): AutoMovieCoreMotionBound.IWindow {
    return {
      interval: { start: 0, end },
      speed,
      travel: (start: number, stop: number): number => (stop - start) * speed,
      advance: (t: number, gap: number): number | undefined =>
        speed === 0 ? undefined : t + gap / speed,
    };
  }
  const grid: number[] = [0, 0.5, 1, 1.5, 2, 2.5, 3];

  it("skips every grid time strictly before the gap's reach", () => {
    // From t = 0 a gap of 1 at speed 1 reaches t = 1, which is not skipped.
    assert.equal(nextMotionBoundGrid(window(3, 1), grid, 0, 1), 2);
    assert.equal(nextMotionBoundGrid(window(3, 1), grid, 2, 1.2), 5);
  });

  it("stops at the window's end and steps once when the window cannot advance", () => {
    assert.equal(nextMotionBoundGrid(window(1.5, 0.01), grid, 0, 1), 4);
    assert.equal(nextMotionBoundGrid(window(3, 0), grid, 3, 1), 4);
  });
});
