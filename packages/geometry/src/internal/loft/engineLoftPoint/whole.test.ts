import assert from "node:assert/strict";
import { requireLoftSample } from "../../test/engine/geometry/requireLoftSample";
import { describe, test } from "vitest";

import { whole } from "./whole";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

// A spline chain of order 4 whose section is the fixed point (2, -5) at every station.
const layer = (y: number, lift?: number[]): IAutoMovieLoftChain.ILayer => ({
  y,
  coefficients: [2, 2, 2, 2, -5, -5, -5, -5],
  slopes: [0, 0, 0, 0, 0, 0, 0, 0],
  ...(lift === undefined ? {} : { lift, liftSlopes: [0, 0, 0, 0] }),
});
const chain = (lift?: number[]): IAutoMovieLoftChain => ({
  name: "column",
  basis: "spline",
  order: 4,
  rule: "polar",
  samples: 4,
  layers: [layer(0, lift), layer(10, lift)],
});
const near = (actual: readonly number[], expected: readonly number[]): void =>
  actual.forEach((x, i) => assert.ok(Math.abs(x - expected[i]!) < 1e-12, `${i}: ${x} vs ${expected[i]}`));

describe("whole", () => {
  test("shares one station search between section, frame and lift", () => {
    let probes: number = 0;
    const source = chain();
    source.layers = [0, 1, 2, 3, 4].map((y: number) => layer(y, [1, 1, 1, 1]));
    Object.defineProperty(source.layers[2]!, "y", { get(): number { ++probes; return 2; } });
    near(requireLoftSample(whole(source, 0.5), 0.25), [2, 1.5, -5]);
    assert.equal(probes, 1);
  });

  test("places the section in the station's horizontal frame at every phase", () => {
    const read = whole(chain(), 3.5);
    for (const t of [0, 1.2, 4, -2]) near(requireLoftSample(read, t), [2, 3.5, -5]);
  });

  test("raises a lifted section along the frame normal", () => {
    // The frame (x, z) has normal v × u = +y.
    near(requireLoftSample(whole(chain([1.5, 1.5, 1.5, 1.5]), 3.5), 0.7), [2, 5, -5]);
  });
});
