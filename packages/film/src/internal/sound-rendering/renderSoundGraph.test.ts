import { nclose } from "@automovie/config";
import type { AutoMovieSoundNode } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { renderSoundGraph } from "./renderSoundGraph";

const RATE: number = 48_000;

function render(node: AutoMovieSoundNode, seconds: number = 1): Float64Array {
  return renderSoundGraph({ type: "graph", seconds, node }, RATE, 5, Infinity);
}

/** Root mean square of the second half, after a filter has settled. */
function level(samples: Float64Array): number {
  const late: Float64Array = samples.subarray(samples.length / 2);
  return Math.sqrt(late.reduce((sum: number, value: number): number => sum + value * value, 0) / late.length);
}

describe("renderSoundGraph", (): void => {
  test("sweeps a frequency without a jump and leaves out harmonics above Nyquist", (): void => {
    const swept: Float64Array = render({ type: "oscillator", hz: [{ at: 0, value: 100 }, { at: 1, value: 300 }] });
    assert.equal(swept.length, RATE);
    // The phase is the integral of 100 + 200 t.
    for (let index: number = 0; index < RATE; index += 997) {
      const t: number = index / RATE;
      assert.ok(nclose(swept[index]!, Math.sin(2 * Math.PI * (100 * t + 100 * t * t)), 1e-8));
    }
    const high: Float64Array = render({ type: "oscillator", hz: 10_000, harmonics: [1, 0.5, 0.3] }, 0.01);
    for (const [index, value] of high.entries()) {
      const turn: number = (2 * Math.PI * 10_000 * index) / RATE;
      assert.ok(nclose(value, Math.sin(turn) + 0.5 * Math.sin(2 * turn), 1e-8));
    }
  });

  test("passes the tones that its filters name", (): void => {
    function filtered(pass: "low" | "high" | "band", hz: number, q?: number): number {
      return level(render({ type: "filter", pass, hz: 1000, q, input: { type: "oscillator", hz } })) * Math.SQRT2;
    }
    // A corner without a peak is 3 dB down at its frequency and falls by 12 dB
    // for each octave; a band keeps its centre.
    assert.ok(nclose(filtered("low", 1000), Math.SQRT1_2, 1e-3));
    assert.ok(nclose(filtered("high", 1000), Math.SQRT1_2, 1e-3));
    assert.ok(nclose(filtered("band", 1000, 5), 1, 1e-3));
    assert.ok(filtered("low", 100) > 0.99 && filtered("low", 8000) < 0.02);
    assert.ok(filtered("high", 8000) > 0.99 && filtered("high", 125) < 0.02);
    assert.ok(filtered("band", 250, 5) < 0.06 && filtered("band", 4000, 5) < 0.06);
  });

  test("shapes, adds and separates its nodes", (): void => {
    const constant: AutoMovieSoundNode = { type: "oscillator", hz: 12_000, harmonics: [1] };
    const shaped: Float64Array = render({
      type: "gain", gain: [{ at: 0.25, value: 0 }, { at: 0.75, value: 2 }], input: constant,
    });
    // Samples 1, 5, 9 and so on of a quarter-rate sine are its peaks.
    assert.ok(nclose(shaped[RATE / 8 + 1]!, 0, 1e-12));
    assert.ok(nclose(shaped[RATE / 2 + 1]!, 1 + 4 / RATE, 1e-6));
    assert.ok(nclose(shaped[RATE - 3]!, 2, 1e-6));

    const noise: AutoMovieSoundNode = { type: "noise" };
    const alone: Float64Array = render(noise);
    const pair: Float64Array = render({ type: "sum", inputs: [noise, noise] });
    // Uniform noise has a level of 1 / sqrt(3), and two apart add by power.
    assert.ok(nclose(level(alone), Math.sqrt(1 / 3), 1e-2));
    assert.ok(nclose(level(pair), Math.sqrt(2 / 3), 1e-2));
    assert.deepEqual(render(noise), alone);
    assert.ok(render({ type: "sum", inputs: [] }).every((value: number): boolean => value === 0));
  });

  test("colours a noise by a power of the frequency and keeps its loudness", (): void => {
    function band(hz: number, power?: number): number {
      return level(render({ type: "filter", pass: "band", hz, q: 5, input: { type: "noise", power } }, 4));
    }
    // A band as wide as its centre is high holds hz^(power + 1), so four octaves apart
    // the level of white noise is 4 times as high and that of brown noise a quarter.
    for (const [power, rise] of [[undefined, 4], [-1, 1], [-2, 1 / 4]] as const)
      assert.ok(Math.abs(band(4000, power) / band(250, power) / rise - 1) < 0.15, `${power}`);
    const pink: number = level(render({ type: "noise", power: -1 }, 4));
    assert.ok(Math.abs(pink / Math.sqrt(1 / 3) - 1) < 0.1, `${pink}`);
  });
});
