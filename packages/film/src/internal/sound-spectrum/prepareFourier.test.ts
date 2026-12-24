import assert from "node:assert/strict";
import { test } from "vitest";

import type { IFourier } from "./IFourier";
import { prepareFourier } from "./prepareFourier";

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
