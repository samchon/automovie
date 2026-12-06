import type { IAutoMovieLoftChain, IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { point } from "./point";

describe("point", () => {
  test("reads the chain's surface point at a station and phase", () => {
    const surface = { name: "s", orientation: 1, point: (s: number, t: number) => [s, t, 1], jet: () => null } as unknown as IAutoMovieSolidSurface;
    const chain = {
      name: "c",
      order: 1,
      rule: "polar",
      samples: 4,
      layers: [
        { y: 0, coefficients: [], slopes: [] },
        { y: 10, coefficients: [], slopes: [] },
      ],
      solid: { surface },
    } as unknown as IAutoMovieLoftChain;
    assert.deepEqual(point(chain, 4, 0.5), [4, 0.5, 1]);
  });
});
