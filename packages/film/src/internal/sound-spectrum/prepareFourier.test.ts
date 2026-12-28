import assert from "node:assert/strict";
import { test } from "vitest";

import type { IFourier } from "./IFourier";
import { MINIMUM_PHASE_RING } from "./MINIMUM_PHASE_RING";
import { filterMinimumPhase } from "./filterMinimumPhase";
import { prepareFourier } from "./prepareFourier";
import { prepareMinimumPhaseFilter } from "./prepareMinimumPhaseFilter";

test("equals the sum that defines it, at the next power of two, and undoes itself", (): void => {
  const fourier: IFourier = prepareFourier(13);
  assert.equal(fourier.size, 16);
  const re: Float64Array = Float64Array.from({ length: 16 }, (_, n): number => Math.sin(1 + n * n));
  const im: Float64Array = Float64Array.from({ length: 16 }, (_, n): number => Math.cos(3 * n) / (1 + n));
  const [x, y]: [Float64Array, Float64Array] = [re.slice(), im.slice()];
  fourier.forward(re, im);
  for (let k: number = 0; k < 16; ++k) {
    let [a, b]: [number, number] = [0, 0];
    for (let n: number = 0; n < 16; ++n) {
      const phase: number = (-2 * Math.PI * k * n) / 16;
      a += x[n]! * Math.cos(phase) - y[n]! * Math.sin(phase);
      b += x[n]! * Math.sin(phase) + y[n]! * Math.cos(phase);
    }
    assert.ok(Math.hypot(re[k]! - a, im[k]! - b) < 1e-12);
  }
  fourier.inverse(re, im);
  for (let n: number = 0; n < 16; ++n) assert.ok(Math.hypot(re[n]! - x[n]!, im[n]! - y[n]!) < 1e-14);
});

test("precomputed swaps and exact power-of-two inverse scale preserve Object.is bits including -0 and subnormals", (): void => {
  for (const length of [2, 4, 16, 64]) {
    const fourier: IFourier = prepareFourier(length);
    const re: Float64Array = new Float64Array(fourier.size);
    const im: Float64Array = new Float64Array(fourier.size);
    re[0] = -0;
    im[0] = -0;
    re[1] = Number.MIN_VALUE * 32;
    im[1] = -Number.MIN_VALUE * 16;
    for (let n: number = 2; n < fourier.size; ++n) {
      re[n] = ((n % 5) - 2) * 0.25;
      im[n] = ((n % 3) - 1) * 0.125;
    }
    const refRe: Float64Array = re.slice();
    const refIm: Float64Array = im.slice();
    fourier.forward(re, im);
    fourier.inverse(re, im);
    fourier.forward(refRe, refIm);
    fourier.forward(refIm, refRe);
    for (let i: number = 0; i < fourier.size; ++i) {
      assert.ok(Object.is(re[i], refRe[i]! / fourier.size), `re[${i}]`);
      assert.ok(Object.is(im[i], refIm[i]! / fourier.size), `im[${i}]`);
    }
  }
});

test("prepareMinimumPhaseFilter builds the cepstral kernel once and reuses it across signals with Object.is parity", (): void => {
  const base: IFourier = prepareFourier(2 * MINIMUM_PHASE_RING);
  let forwards: number = 0;
  let inverses: number = 0;
  const counted: IFourier = {
    size: base.size,
    forward(re: Float64Array, im: Float64Array): void {
      ++forwards;
      base.forward(re, im);
    },
    inverse(re: Float64Array, im: Float64Array): void {
      ++inverses;
      base.inverse(re, im);
    },
  };
  let decibelCalls: number = 0;
  const decibels = (hz: number): number => {
    ++decibelCalls;
    return hz <= 500 ? -1 : -1 - 12 * Math.min(1, (hz - 500) / 7500);
  };
  const prepared = prepareMinimumPhaseFilter(decibels, 48_000, counted);
  assert.equal(decibelCalls, base.size / 2 + 1);
  assert.equal(forwards, 2);
  assert.equal(inverses, 2);

  const signalA: Float64Array = Float64Array.of(1, -0.5, 0.25, 0.125);
  const signalB: Float64Array = Float64Array.of(0.5, 0.5, -0.25, 0.75);
  const outA: Float64Array = prepared.apply(signalA);
  const outB: Float64Array = prepared.apply(signalB);
  const outEmpty: Float64Array = prepared.apply(new Float64Array(0));

  assert.equal(decibelCalls, base.size / 2 + 1);
  assert.equal(forwards, 4);
  assert.equal(inverses, 4);
  assert.equal(outEmpty.length, MINIMUM_PHASE_RING);
  assert.ok(outEmpty.every((v: number): boolean => Object.is(v, 0)));

  const freshA: Float64Array = filterMinimumPhase(signalA, decibels, 48_000, base);
  const freshB: Float64Array = filterMinimumPhase(signalB, decibels, 48_000, base);
  for (let i: number = 0; i < outA.length; ++i) {
    assert.ok(Object.is(outA[i], freshA[i]), `A[${i}]`);
    assert.ok(Object.is(outB[i], freshB[i]), `B[${i}]`);
  }
});

test("eighth-wave twiddle recurrence matches direct DFT across small and large power-of-two sizes", (): void => {
  for (const size of [2, 4, 8, 16, 256, 4096, 16384, 32768]) {
    const fourier: IFourier = prepareFourier(size);
    assert.equal(fourier.size, size);
    const re: Float64Array = Float64Array.from(
      { length: size },
      (_, n): number => Math.sin(0.37 * n + 1) + 0.25 * Math.cos(1.13 * n),
    );
    const im: Float64Array = Float64Array.from(
      { length: size },
      (_, n): number => Math.cos(0.71 * n - 0.5) / (1 + (n % 7)),
    );
    const origRe: Float64Array = re.slice();
    const origIm: Float64Array = im.slice();
    fourier.forward(re, im);
    // Spot-check DFT bins directly against exact trig formula.
    const bins: number[] =
      size <= 16
        ? Array.from({ length: size }, (_, k): number => k)
        : [0, 1, size >> 3, size >> 2, (size >> 1) - 1, size - 1];
    for (const k of bins) {
      let a: number = 0;
      let b: number = 0;
      for (let n: number = 0; n < size; ++n) {
        const phase: number = (-2 * Math.PI * ((k * n) % size)) / size;
        a += origRe[n]! * Math.cos(phase) - origIm[n]! * Math.sin(phase);
        b += origRe[n]! * Math.sin(phase) + origIm[n]! * Math.cos(phase);
      }
      assert.ok(Math.hypot(re[k]! - a, im[k]! - b) < 1e-10, `size=${size} bin=${k}`);
    }
    fourier.inverse(re, im);
    let maxRt: number = 0;
    for (let n: number = 0; n < size; ++n)
      maxRt = Math.max(maxRt, Math.hypot(re[n]! - origRe[n]!, im[n]! - origIm[n]!));
    assert.ok(maxRt < 1e-12, `size=${size} roundtrip=${maxRt}`);
  }
});
