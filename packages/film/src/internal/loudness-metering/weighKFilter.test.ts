import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareKWeighting } from "./prepareKWeighting";
import { weighKFilter } from "./weighKFilter";

const WEIGHTING: ReturnType<typeof prepareKWeighting> = prepareKWeighting(48_000);

function settle(input: (n: number) => number, count: number, channel: number = 0): number {
  const filter: Float64Array = new Float64Array(16);
  let y: number = 0;
  for (let n: number = 0; n < count; ++n) y = weighKFilter(filter, WEIGHTING, channel, input(n));
  return y;
}

// BS.1770-5 Tables 1 and 2 at 48 kHz. At z = 1 the shelf passes DC with unit
// gain and the RLB high-pass blocks it; at z = -1 the gains are
// (b0 - b1 + b2) / (1 - a1 + a2) for each stage.
describe("weighKFilter", (): void => {
  test("blocks DC", (): void => {
    assert.ok(Math.abs(settle((): number => 1, 20_000)) < 1e-9);
  });

  test("lifts the Nyquist tone by the product of both stages' gains, about +4.04 dB", (): void => {
    const shelf: number = (1.53512485958697 + 2.69169618940638 + 1.19839281085285) / (1 + 1.69065929318241 + 0.73248077421585);
    const highPass: number = 4 / (1 + 1.99004745483398 + 0.99007225036621);
    const y: number = settle((n: number): number => (n % 2 === 0 ? 1 : -1), 20_000);
    assert.ok(Math.abs(Math.abs(y) - shelf * highPass) < 1e-9);
  });

  test("passes 997 Hz with the +0.691 dB that the loudness offset removes", (): void => {
    const filter: Float64Array = new Float64Array(8);
    let energy: number = 0;
    const total: number = 48_000 * 2;
    for (let n: number = 0; n < total; ++n) {
      const y: number = weighKFilter(filter, WEIGHTING, 0, Math.sin((2 * Math.PI * 997 * n) / 48_000));
      if (n >= 48_000) energy += y * y;
    }
    const gainDb: number = 10 * Math.log10((energy / 48_000) / 0.5);
    assert.ok(Math.abs(gainDb - 0.691) < 0.01);
  });

  test("keeps each channel's memory apart", (): void => {
    const filter: Float64Array = new Float64Array(16);
    weighKFilter(filter, WEIGHTING, 1, 0.75);
    assert.ok(Math.abs(weighKFilter(filter, WEIGHTING, 0, 1) - 1.53512485958697) < 1e-12);
  });
});
