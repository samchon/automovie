import assert from "node:assert/strict";
import { test } from "vitest";

import { distanceGain } from "./distanceGain";
import { highFrequencyPole } from "./highFrequencyPole";

test("loses 6.02 dB for each doubling of the distance beyond the reference", (): void => {
  for (const metres of [1, 2, 10, 100])
    assert.ok(Math.abs(20 * Math.log10(distanceGain(metres) / distanceGain(2 * metres)) - 6.0206) < 1e-4);
  assert.equal(distanceGain(0), 1);
  assert.equal(distanceGain(6, 3), 0.5);
});

test("passes the band at 8 kHz with the declared gain at every sample rate and low tones unchanged", (): void => {
  for (const rate of [24_000, 48_000, 96_000])
    for (const gain of [0.05, 0.5, 0.99]) {
      const pole: number = highFrequencyPole(gain, rate);
      const response = (hz: number): number => {
        const angle: number = (2 * Math.PI * hz) / rate;
        return (1 - pole) / Math.hypot(1 - pole * Math.cos(angle), pole * Math.sin(angle));
      };
      assert.ok(pole >= 0 && pole < 1);
      assert.ok(Math.abs(response(8000) - gain) < 1e-9);
      assert.equal(response(0), 1);
    }
  assert.equal(highFrequencyPole(1, 48_000), 0);
});
