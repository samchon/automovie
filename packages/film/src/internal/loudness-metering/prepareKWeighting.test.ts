import assert from "node:assert/strict";
import { test } from "vitest";
import { prepareKWeighting } from "./prepareKWeighting";
import { weighKFilter } from "./weighKFilter";

test("gives the table of BS.1770-5 at 48 kHz", (): void => {
  const { shelfB, shelfA, highPassA } = prepareKWeighting(48_000);
  const table: number[] = [
    1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585,
    -1.99004745483398, 0.99007225036621,
  ];
  [...shelfB, ...shelfA, ...highPassA].forEach((value, i): void => assert.ok(Math.abs(value - table[i]!) < 1e-10));
});

test("weighs a 997 Hz tone alike at every sample rate", (): void => {
  for (const rate of [44_100, 48_000, 96_000]) {
    const filter: Float64Array = new Float64Array(8);
    const weighting: ReturnType<typeof prepareKWeighting> = prepareKWeighting(rate);
    let energy: number = 0;
    for (let n: number = 0; n < 2 * rate; ++n) {
      const y: number = weighKFilter(filter, weighting, 0, Math.sin(2 * Math.PI * 997 * n / rate));
      if (n >= rate) energy += y * y / rate;
    }
    // Annex 1: a full-scale 997 Hz sine in one channel reads -3.01 LUFS.
    assert.ok(Math.abs(-0.691 + 10 * Math.log10(energy) + 3.01) < 0.05);
  }
});
