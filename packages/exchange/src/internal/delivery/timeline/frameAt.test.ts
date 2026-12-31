import type { IAutoMovieProductionFrameRate } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { frameAt } from "./frameAt";

test.each<IAutoMovieProductionFrameRate>([
  { numerator: 24, denominator: 1 },
  { numerator: 25, denominator: 1 },
  { numerator: 30000, denominator: 1001 },
  { numerator: 60, denominator: 1 },
])("finds each second of a frame across rounding boundaries up to ten hours at $numerator/$denominator", (rate: IAutoMovieProductionFrameRate): void => {
  const maxFrame: number = Math.round((36000 * rate.numerator) / rate.denominator);
  const probes: Set<number> = new Set<number>();
  for (let frame: number = 0; frame <= 64 && frame <= maxFrame; ++frame)
    probes.add(frame);
  for (let bit: number = 64; bit <= maxFrame; bit *= 2) {
    for (let delta: number = -2; delta <= 2; ++delta) {
      const candidate: number = bit + delta;
      if (candidate >= 0 && candidate <= maxFrame) probes.add(candidate);
    }
  }
  for (let frame: number = Math.max(0, maxFrame - 64); frame <= maxFrame; ++frame)
    probes.add(frame);
  for (const frame of probes) {
    // The product is exact, so the quotient alone rounds.
    const found = frameAt((frame * rate.denominator) / rate.numerator, rate, 1);
    if (found.frame !== frame || !found.onFrame) assert.fail("frame " + frame);
  }
});

test("tells a second a thousandth of a frame away at the start and after ten hours", (): void => {
  const rate: IAutoMovieProductionFrameRate = { numerator: 30000, denominator: 1001 };
  for (const frame of [1, 1_078_920])
    assert.equal(frameAt(((frame + 0.001) * 1001) / 30000, rate, 200).onFrame, false);
});
