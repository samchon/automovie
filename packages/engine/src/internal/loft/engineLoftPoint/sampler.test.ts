import type { IAutoMovieLoftChain, IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { sampler } from "./sampler";

describe("sampler", () => {
  const layers = [
    { y: 0, coefficients: [], slopes: [] },
    { y: 10, coefficients: [], slopes: [] },
  ];
  const solid = (surface: Partial<IAutoMovieSolidSurface>): IAutoMovieLoftChain =>
    ({ name: "c", order: 1, rule: "polar", samples: 4, layers, solid: { surface } }) as unknown as IAutoMovieLoftChain;

  test("reads a solid chain's own point reader", () => {
    const read = sampler(solid({ point: (s: number, t: number) => [s, t, 2] }), 3);
    assert.deepEqual(read(0.25), [3, 0.25, 2]);
  });

  test("reads a solid chain's jet point without a point reader", () => {
    const read = sampler(solid({ jet: (s: number, t: number) => ({ p: [s, t, 3] }) as IAutoMovieSolidSurface.IJet }), 3);
    assert.deepEqual(read(0.25), [3, 0.25, 3]);
  });

  test("refuses a station outside a solid chain's layers", () => {
    assert.throws(() => sampler(solid({ point: (s: number, t: number) => [s, t, 2] }), 11));
  });
});
