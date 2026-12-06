import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareSplitForkSkinExtend } from "./prepareSplitForkSkinExtend";

describe("prepareSplitForkSkinExtend", () => {
  // A surface quadratic in the station u: (u, c, u^2 + u c - 3 c^2).
  const quadratic = (u: number, c: number): IAutoMovieSolidSurface.IJet => ({
    p: [u, c, u * u + u * c - 3 * c * c],
    u: [1, 0, 2 * u + c],
    v: [0, 1, u - 6 * c],
    uu: [0, 0, 2],
    uv: [0, 0, 1],
    vv: [0, 0, -6],
  });
  const host = (jet: (u: number, c: number) => IAutoMovieSolidSurface.IJet, stations: number[] = []): IAutoMovieSolidSurface => ({
    name: "host",
    jet: (u: number, c: number): IAutoMovieSolidSurface.IJet => {
      stations.push(u);
      return jet(u, c);
    },
    orientation: 1,
  });

  test("reads the host itself on the kept side", () => {
    assert.deepEqual(prepareSplitForkSkinExtend(host(quadratic), 2, 1, 0.5, 0.25), quadratic(2.5, 0.25));
    assert.deepEqual(prepareSplitForkSkinExtend(host(quadratic), 2, -1, -0.5, 0.25), quadratic(1.5, 0.25));
  });

  test("extends past the edge from kept-side samples only", () => {
    const stations: number[] = [];
    prepareSplitForkSkinExtend(host(quadratic, stations), 2, 1, -0.5, 0.25);
    assert.deepEqual([...stations].sort(), [2, 2.5, 3]);
  });

  test("reproduces a surface quadratic in the station exactly", () => {
    // 3 f(0) - 3 f(-s) + f(-2s) and 3 f'(-s) - 2 f'(-2s) and 4 f''(-2s) - 3 f''(-s) are exact through degree two.
    assert.deepEqual(prepareSplitForkSkinExtend(host(quadratic), 2, 1, -0.5, 0.25), quadratic(1.5, 0.25));
  });
});
