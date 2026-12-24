import assert from "node:assert/strict";
import { test } from "vitest";

import { filterBands } from "./filterBands";

const RATE: number = 48_000;

/** The level in decibels of a filter's answer to an impulse at one frequency. */
function decibels(answer: Float64Array, hz: number): number {
  let [re, im]: [number, number] = [0, 0];
  for (const [n, sample] of answer.entries()) {
    re += sample * Math.cos((2 * Math.PI * hz * n) / RATE);
    im += sample * Math.sin((2 * Math.PI * hz * n) / RATE);
  }
  return 20 * Math.log10(Math.hypot(re, im));
}

test("gives each band its level, the middle of two bands the mean of their decibels, and holds the ends", (): void => {
  // 1, 3 and 40 dB down.
  const bands = [[250, 1], [1000, 3], [8000, 40]].map(([hz, loss]) => ({ hz: hz!, gain: 10 ** (-loss! / 20) }));
  const answer: Float64Array = filterBands(Float64Array.of(1), bands, RATE);
  for (const [hz, expected] of [[50, -1], [250, -1], [500, -2], [1000, -3], [Math.sqrt(8e6), -21.5], [8000, -40], [16_000, -40]] as const)
    assert.ok(Math.abs(decibels(answer, hz) - expected) < 0.05, `${hz} Hz: ${decibels(answer, hz)} dB`);
});

test("answers from the first sample and changes a flat loss into a gain alone", (): void => {
  const falling: Float64Array = filterBands(Float64Array.of(1), [{ hz: 500, gain: 1 }, { hz: 4000, gain: 0.05 }], RATE);
  const energy = (samples: Float64Array): number => samples.reduce((sum, value): number => sum + value * value, 0);
  // A filter of linear phase would hold its energy in the middle of its answer.
  assert.ok(energy(falling.slice(0, 48)) > 0.95 * energy(falling));
  const signal: Float64Array = Float64Array.of(0.5, -0.25, 1, 0);
  const flat: Float64Array = filterBands(signal, [{ hz: 1000, gain: 0.25 }], RATE);
  assert.ok(flat.every((value, n): boolean => Math.abs(value - 0.25 * (signal[n] ?? 0)) < 1e-12));
});
