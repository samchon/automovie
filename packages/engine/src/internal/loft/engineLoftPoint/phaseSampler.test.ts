import type { IAutoMovieLoftChain, IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { phaseSampler } from "./phaseSampler";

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

describe("phaseSampler", () => {
  test("places the section point with a vanishing phase tangent", () => {
    const at = phaseSampler(chain(), 3.5)(1.2);
    near(at.p, [2, 3.5, -5]);
    near(at.t, [0, 0, 0]);
  });

  test("reads a solid chain's own jet", () => {
    const surface = {
      name: "s",
      orientation: 1,
      jet: (s: number, t: number) => ({ p: [s, t, 0], u: [1, 0, 0], v: [0, 1, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0] }),
    } as unknown as IAutoMovieSolidSurface;
    const solid = { ...chain(), solid: { surface } } as unknown as IAutoMovieLoftChain;
    assert.deepEqual(phaseSampler(solid, 3.5)(1.2), { p: [3.5, 1.2, 0], t: [0, 1, 0] });
  });
});
