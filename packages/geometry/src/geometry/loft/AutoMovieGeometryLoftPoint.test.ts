import { AutoMovieGeometryLoftChain } from "./AutoMovieGeometryLoftChain";
import { AutoMovieGeometryLoftPoint } from "./AutoMovieGeometryLoftPoint";
import { AutoMovieGeometryViewLoft } from "./AutoMovieGeometryViewLoft";
import * as AutoMovieGeometrySolidConstructionOperations from "../../operations/AutoMovieGeometrySolidConstructionOperations";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ConstructionShapes } from "../../internal/test/engine/construction/ConstructionShapes";
import { requireGeometryValue as admitted } from "../../internal/test/engine/geometry/requireGeometryValue";
import type { IAutoMovieLoftChain } from "./IAutoMovieLoftChain";
import type { IAutoMovieViewLoft } from "./IAutoMovieViewLoft";
import type { IAutoMovieSolidSurface } from "../solid/IAutoMovieSolidSurface";

const partConstructionViews = AutoMovieGeometrySolidConstructionOperations.partConstructionViews;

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

test("retained poles support chart samples but never fabricate a coefficient centroid", (): void => {
  const loft: IAutoMovieViewLoft.IResult = AutoMovieGeometryViewLoft.create(admitted(partConstructionViews(
    ConstructionShapes.ellipsoid("column", ConstructionShapes.DOWN, 0.02, 0.015, 0.05),
  )));
  const chain: IAutoMovieLoftChain | null = loft.chain;
  assert.ok(chain?.pole?.source && chain.opposite?.source);
  for (const s of [-50, 50]) {
    const placed: ReturnType<typeof AutoMovieGeometryLoftChain.placement> = AutoMovieGeometryLoftChain.placement(chain, s);
    assert.ok(!placed.success);
    assert.equal(placed.errors[0]!.path, "$input.station");
  }
  for (const s of [-50, -49, 0, 49, 50]) {
    const point: ReturnType<typeof AutoMovieGeometryLoftPoint.sampler> = AutoMovieGeometryLoftPoint.sampler(chain, s);
    const phase: ReturnType<typeof AutoMovieGeometryLoftPoint.phaseSampler> = AutoMovieGeometryLoftPoint.phaseSampler(chain, s);
    assert.ok(point.success && phase.success);
    assert.ok(phase.value(0).success);
    // The axis points down -Z. Plane placement allows 1e-9 mm for frame arithmetic.
    assert.ok(Math.abs(admitted(point.value(0))[2] + s) <= 1e-9);
  }
});
