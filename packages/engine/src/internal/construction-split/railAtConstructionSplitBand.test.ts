import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { railAtConstructionSplitBand } from "./railAtConstructionSplitBand";

describe("railAtConstructionSplitBand", () => {
  const surface: IAutoMovieSolidSurface = {
    name: "cylinder",
    orientation: 1,
    jet: (u: number, v: number): IAutoMovieSolidSurface.IJet => ({
      p: [Math.cos(v), Math.sin(v), u],
      u: [0, 0, 1],
      v: [-Math.sin(v), Math.cos(v), 0],
      uu: [0, 0, 0],
      uv: [0, 0, 0],
      vv: [-Math.cos(v), -Math.sin(v), 0],
    }),
  };

  test("reads the one station at every phase without a curve", () => {
    assert.equal(railAtConstructionSplitBand({ surface, station: 12, into: 1 }, 2), 12);
  });

  test("reads the curve's station at the phase", () => {
    const side = { surface, station: 12, into: -1 as const, along: (psi: number): number => 10 + psi };
    assert.equal(railAtConstructionSplitBand(side, 2), 12);
    assert.equal(railAtConstructionSplitBand(side, 3), 13);
  });
});
