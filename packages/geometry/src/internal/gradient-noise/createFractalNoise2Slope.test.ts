import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { INoiseSlope2 } from "./INoiseSlope2";
import { createFractalNoise2Slope } from "./createFractalNoise2Slope";

describe("createFractalNoise2Slope", () => {
  const seed: string = "0123456789abcdef";

  test("gives the rate at which its own value changes", () => {
    const noise: (x: number, y: number) => INoiseSlope2 =
      createFractalNoise2Slope(seed, 3, 0.5);
    const step: number = 1e-5;
    for (let i: number = 0; i < 64; ++i) {
      const x: number = i * 0.37 - 11;
      const y: number = i * 0.61 - 19;
      const slope: INoiseSlope2 = noise(x, y);
      const alongX: number =
        (noise(x + step, y).value - noise(x - step, y).value) / (2 * step);
      const alongY: number =
        (noise(x, y + step).value - noise(x, y - step).value) / (2 * step);
      assert.ok(nclose(slope.x, alongX, 1e-6), `${slope.x} and ${alongX}`);
      assert.ok(nclose(slope.y, alongY, 1e-6), `${slope.y} and ${alongY}`);
    }
  });
});
