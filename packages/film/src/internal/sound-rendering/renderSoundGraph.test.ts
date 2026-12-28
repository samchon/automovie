import { nclose } from "@automovie/config";
import type { AutoMovieSoundNode } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { filterSound } from "./filterSound";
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

  test("filterSound sweep rotation matches direct per-sample biquad coefficients within 1e-11", (): void => {
    const length: number = 4096;
    const input: Float64Array = Float64Array.from(
      { length },
      (_: unknown, i: number): number =>
        Math.sin((2 * Math.PI * 440 * i) / RATE) +
        0.5 * Math.sin((2 * Math.PI * 3200 * i) / RATE),
    );
    const fast: Float64Array = input.slice();
    const reference: Float64Array = input.slice();
    const hz = (i: number): number => 200 + (i / length) * 6000;
    filterSound(fast, { pass: "low", q: 1.2 }, hz, RATE);

    // Direct reference per-sample Bristow-Johnson biquad.
    let [x1, x2, y1, y2]: [number, number, number, number] = [0, 0, 0, 0];
    for (let i: number = 0; i < length; ++i) {
      const freq: number = Math.min(hz(i), RATE * 0.499);
      const omega: number = (2 * Math.PI * freq) / RATE;
      const cos: number = Math.cos(omega);
      const alpha: number = Math.sin(omega) / (2 * 1.2);
      const a0: number = 1 + alpha;
      const edge: number = 1 - cos;
      const b0: number = edge / 2 / a0;
      const b1: number = edge / a0;
      const b2: number = b0;
      const a1: number = (-2 * cos) / a0;
      const a2: number = (1 - alpha) / a0;
      const x0: number = reference[i]!;
      const y0: number = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1;
      x1 = x0;
      y2 = y1;
      y1 = y0;
      reference[i] = y0;
    }
    let maxDiff: number = 0;
    for (let i: number = 0; i < length; ++i)
      maxDiff = Math.max(maxDiff, Math.abs(fast[i]! - reference[i]!));
    assert.ok(maxDiff < 1e-11, `maxDiff=${maxDiff}`);

    // Positive control: shifting the sweep frequency changes the filtered output.
    const shifted: Float64Array = input.slice();
    filterSound(shifted, { pass: "low", q: 1.2 }, (i) => hz(i) + 500, RATE);
    assert.ok(shifted.some((v, i) => Math.abs(v - fast[i]!) > 1e-3));
  });

  test("oscillator Chebyshev harmonics and constant-pitch rotation match direct sine sum within 1e-11", (): void => {
    const harmonics: readonly number[] = [1, 0.5, 0.25, 0.125, 0.0625, 0.03125];
    const steady: Float64Array = render(
      { type: "oscillator", hz: 220, harmonics },
      0.1,
    );
    let maxSteadyDiff: number = 0;
    for (let i: number = 0; i < steady.length; ++i) {
      const turns: number = ((220 * i) / RATE) % 1;
      let expected: number = 0;
      for (let order: number = 1; order <= harmonics.length; ++order)
        expected += harmonics[order - 1]! * Math.sin(2 * Math.PI * order * turns);
      maxSteadyDiff = Math.max(maxSteadyDiff, Math.abs(steady[i]! - expected));
    }
    assert.ok(maxSteadyDiff < 1e-11, `maxSteadyDiff=${maxSteadyDiff}`);

    // Positive control: different harmonic weights change output.
    const brighter: Float64Array = render(
      { type: "oscillator", hz: 220, harmonics: [1, 0.5, 0.8, 0.125, 0.0625, 0.03125] },
      0.1,
    );
    assert.ok(brighter.some((v, i) => Math.abs(v - steady[i]!) > 0.1));
  });

  test("evaluates deeply nested sound graphs iteratively with exact gain chaining and left-to-right noise order", (): void => {
    const depth: number = 400;
    let deep: AutoMovieSoundNode = { type: "oscillator", hz: 440 };
    let expectedScale: number = 1;
    for (let i: number = 0; i < depth; ++i) {
      deep = { type: "gain", gain: 0.999, input: deep };
      expectedScale *= 0.999;
    }
    const base: Float64Array = render({ type: "oscillator", hz: 440 }, 0.01);
    const actual: Float64Array = render(deep, 0.01);
    let maxDiff: number = 0;
    for (let i: number = 0; i < base.length; ++i)
      maxDiff = Math.max(maxDiff, Math.abs(actual[i]! - base[i]! * expectedScale));
    assert.ok(maxDiff < 1e-12, `maxDiff=${maxDiff}`);

    // Verify left-to-right noise stream identity across nested sum children.
    const first: Float64Array = render({ type: "noise" }, 0.01);
    const pairSum: Float64Array = render(
      {
        type: "sum",
        inputs: [
          { type: "noise" },
          { type: "gain", gain: 0.5, input: { type: "noise" } },
        ],
      },
      0.01,
    );
    const doubleSum: Float64Array = render(
      {
        type: "sum",
        inputs: [{ type: "noise" }, { type: "noise" }],
      },
      0.01,
    );
    // Recover second noise stream from doubleSum - first and verify pairSum = first + 0.5 * second.
    let orderDiff: number = 0;
    for (let i: number = 0; i < first.length; ++i) {
      const second: number = doubleSum[i]! - first[i]!;
      orderDiff = Math.max(orderDiff, Math.abs(pairSum[i]! - (first[i]! + 0.5 * second)));
    }
    assert.ok(orderDiff < 1e-12, `orderDiff=${orderDiff}`);

    // Positive control: altering a gain inside the chain changes output.
    const altered: Float64Array = render(
      { type: "gain", gain: 0.5, input: deep },
      0.01,
    );
    assert.ok(altered.some((v, i) => Math.abs(v - actual[i]!) > 0.1));
  });

  test("coupled linear-chirp recurrence matches exact phase accumulation across sweeps and piecewise breaks within 1e-11", (): void => {
    const cases: readonly {
      readonly name: string;
      readonly hz: readonly { readonly at: number; readonly value: number }[];
      readonly harmonics?: readonly number[];
    }[] = [
      {
        name: "rising",
        hz: [{ at: 0, value: 120 }, { at: 0.25, value: 1400 }],
        harmonics: [1, 0.4, 0.2],
      },
      {
        name: "falling",
        hz: [{ at: 0, value: 2400 }, { at: 0.25, value: 200 }],
        harmonics: [1, 0.5],
      },
      {
        name: "piecewise-jump",
        hz: [
          { at: 0, value: 150 },
          { at: 0.1, value: 600 },
          { at: 0.1, value: 1200 },
          { at: 0.2, value: 300 },
          { at: 0.25, value: 300 },
        ],
        harmonics: [1, 0.25],
      },
      {
        name: "tiny-slope-to-hold-knot",
        hz: [
          { at: 0, value: 375 },
          { at: 2 / RATE, value: 375 + 8e-11 },
        ],
        harmonics: [1],
      },
      {
        name: "high-harmonic-sweep",
        hz: [
          { at: 0, value: 200 },
          { at: 0.25, value: 1000 },
        ],
        harmonics: [1, 0.5, 0.25, 0.2, 0.15, 0.1, 0.08, 0.05],
      },
    ];
    for (const c of cases) {
      const actual: Float64Array = render(
        { type: "oscillator", hz: c.hz, harmonics: c.harmonics },
        0.25,
      );
      const harmonics = c.harmonics ?? [1];
      const evalHz = (i: number): number => {
        const t: number = i / RATE;
        if (t <= c.hz[0]!.at) return c.hz[0]!.value;
        for (let k: number = 1; k < c.hz.length; ++k) {
          const prev = c.hz[k - 1]!;
          const next = c.hz[k]!;
          if (t < next.at) {
            const u: number = (t - prev.at) / (next.at - prev.at);
            return prev.value + (next.value - prev.value) * u;
          }
        }
        return c.hz.at(-1)!.value;
      };
      let turns: number = 0;
      let now: number = evalHz(0);
      let maxErr: number = 0;
      for (let i: number = 0; i < actual.length; ++i) {
        let expected: number = 0;
        const phase: number = 2 * Math.PI * turns;
        for (let order: number = 1; order <= harmonics.length; ++order) {
          if (order * now < RATE / 2)
            expected += harmonics[order - 1]! * Math.sin(order * phase);
        }
        maxErr = Math.max(maxErr, Math.abs(actual[i]! - expected));
        const next: number = evalHz(i + 1);
        turns = (turns + (now + next) / 2 / RATE) % 1;
        now = next;
      }
      assert.ok(maxErr < 1e-11, `${c.name} maxErr=${maxErr}`);
    }

    // Positive control: altering the sweep end frequency changes the signal.
    const a: Float64Array = render(
      { type: "oscillator", hz: [{ at: 0, value: 120 }, { at: 0.25, value: 1400 }] },
      0.25,
    );
    const b: Float64Array = render(
      { type: "oscillator", hz: [{ at: 0, value: 120 }, { at: 0.25, value: 1600 }] },
      0.25,
    );
    assert.ok(a.some((v, i) => Math.abs(v - b[i]!) > 0.5));
  });
});
