import { AutoMovieGeometryLoftChain } from "./AutoMovieGeometryLoftChain";
import { AutoMovieGeometryLoftPoint } from "./AutoMovieGeometryLoftPoint";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireGeometryValue as admitted } from "../../internal/test/engine/geometry/requireGeometryValue";
import type { IAutoMovieLoftChain } from "./IAutoMovieLoftChain";
import type { IAutoMovieSolidSurface } from "../solid/IAutoMovieSolidSurface";

type V3 = [number, number, number];

test("out-of-range loft stations are refused before reading solid callbacks", (): void => {
  let calls: number = 0;
  const surface: IAutoMovieSolidSurface = {
    name: "plane", orientation: 1,
    jet(s: number, t: number): ReturnType<IAutoMovieSolidSurface["jet"]> {
      ++calls;
      return { success: true, value: {
        p: [s, t, 0], u: [1, 0, 0], v: [0, 1, 0],
        uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0],
      } };
    },
  };
  const spline: IAutoMovieLoftChain = {
    name: "column", order: 4, basis: "spline", rule: "polar", samples: 4,
    layers: [0, 10].map((y: number): IAutoMovieLoftChain.ILayer => ({
      y, coefficients: [1, 0, -1, 0, 0, 1, 0, -1], slopes: new Array<number>(8).fill(0),
    })),
  };
  const solid: IAutoMovieLoftChain = { ...spline, solid: { surface, stations: [0, 10] } };
  for (const chain of [solid, spline]) {
    for (const outOfRange of [-1, 11]) {
      assert.ok(!AutoMovieGeometryLoftPoint.sampler(chain, outOfRange).success);
      assert.ok(!AutoMovieGeometryLoftPoint.phaseSampler(chain, outOfRange).success);
      assert.ok(!AutoMovieGeometryLoftPoint.point(chain, outOfRange, 0).success);
      assert.ok(!AutoMovieGeometryLoftChain.ring(chain, outOfRange, [0]).success);
    }
  }
  assert.equal(calls, 0);
  const after: V3 = admitted(AutoMovieGeometryLoftPoint.point(solid, 2, -8));
  assert.equal(calls, 1);
  assert.ok(Object.is(after[0], 2) && Object.is(after[1], -8));
});
