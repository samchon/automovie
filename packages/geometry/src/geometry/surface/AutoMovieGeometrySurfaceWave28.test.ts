import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { IAutoMovieLoftChain } from "../loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftViewRead } from "../loft/IAutoMovieLoftViewRead";
import { AutoMovieGeometrySolidVector } from "../solid/AutoMovieGeometrySolidVector";
import { AutoMovieGeometryNativeCoordinate } from "./AutoMovieGeometryNativeCoordinate";
import { AutoMovieGeometrySeamStation } from "./AutoMovieGeometrySeamStation";
import { AutoMovieGeometrySurfacePatch } from "./AutoMovieGeometrySurfacePatch";
import type { IAutoMovieSurfacePatch } from "./IAutoMovieSurfacePatch";

describe("AutoMovieGeometrySeamStation.continuous, SurfacePatch.lay & NativeCoordinate.locate", (): void => {
  test("verifies SeamStation.continuous across scales, framed/unframed chains and refusals", (): void => {
    for (const scale of [0.25, 5]) {
      const chain: IAutoMovieLoftChain = {
        name: `seam-${scale}`,
        basis: "spline",
        order: 4,
        rule: "polar",
        samples: 4,
        layers: [
          {
            y: 0,
            coefficients: [scale, 0, -scale, 0, 0, scale, 0, -scale],
            slopes: [0, 0, 0, 0, 0, 0, 0, 0],
            frame: { origin: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1] },
          },
          {
            y: 2 * scale,
            coefficients: [2 * scale, 0, -2 * scale, 0, 0, 2 * scale, 0, -2 * scale],
            slopes: [0, 0, 0, 0, 0, 0, 0, 0],
            frame: { origin: [0, 2 * scale, 0], u: [1, 0, 0], v: [0, 0, 1] },
          },
          {
            y: 5 * scale,
            coefficients: [scale, 0, -scale, 0, 0, scale, 0, -scale],
            slopes: [0, 0, 0, 0, 0, 0, 0, 0],
            frame: { origin: [0, 5 * scale, 0], u: [1, 0, 0], v: [0, 0, 1] },
          },
        ],
      };
      const cont = AutoMovieGeometrySeamStation.continuous(chain);
      assert.equal(cont.layers.length, 3);
      assert.ok(cont.layers.every((l) => l.curvatures !== undefined && l.frameCurvatures !== undefined));

      // Refusal: keeping a layer that carries no curvatures throws.
      assert.throws(() => AutoMovieGeometrySeamStation.continuous(chain, [1]));
    }
  });

  test("verifies SurfacePatch.lay across scales, rotated planes and refusals", (): void => {
    const frames: readonly [
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
    ][] = [
      [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
      [
        [0, 0, 1],
        [1, 0, 0],
        [0, 1, 0],
      ],
    ];
    for (const scale of [0.5, 4]) {
      for (const [ex, ey, ez] of frames) {
        const count: number = 12;
        const r: number = 3 * scale;
        const pts: AutoMovieVector3Tuple[] = Array.from(
          { length: count },
          (_: unknown, k: number): AutoMovieVector3Tuple => {
            const t: number = (2 * Math.PI * k) / count;
            return AutoMovieGeometrySolidVector.combine([
              [r * AutoMovieGeometryMath.cos(t), ex],
              [r * AutoMovieGeometryMath.sin(t), ey],
            ]);
          },
        );
        const boundary: IAutoMovieSurfacePatch.IBoundarySegment[] = pts.map(
          (start: AutoMovieVector3Tuple) => ({
            start,
            neighbour: { normals: [ez, ez] },
          }),
        );
        const laid = AutoMovieGeometrySurfacePatch.lay({
          boundaries: [boundary],
          deviation: 0.05 * scale,
          vertices: 200,
        });
        assert.equal(laid.success, true);
        if (laid.success) {
          assert.ok(laid.value.indices.length > 0);
          assert.ok(laid.value.positions.length >= count * 3);
        }
      }
    }
    // Refusals: empty boundaries, non-positive / NaN / Infinity deviation.
    assert.equal(
      AutoMovieGeometrySurfacePatch.lay({ boundaries: [], deviation: 0.1, vertices: 100 }).success,
      false,
    );
    assert.equal(
      AutoMovieGeometrySurfacePatch.lay({
        boundaries: [[{ start: [0, 0, 0] }, { start: [1, 0, 0] }, { start: [0, 1, 0] }]],
        deviation: Number.POSITIVE_INFINITY,
        vertices: 100,
      }).success,
      false,
    );
    assert.equal(
      AutoMovieGeometrySurfacePatch.lay({
        boundaries: [[{ start: [0, 0, 0] }, { start: [1, 0, 0] }, { start: [0, 1, 0] }]],
        deviation: Number.NaN,
        vertices: 100,
      }).success,
      false,
    );
  });

  test("verifies NativeCoordinate.locate across scales, components, halves and refusals", (): void => {
    for (const scale of [0.25, 6]) {
      const rx: number = 4 * scale;
      const rz: number = 2.5 * scale;
      const inputs: IAutoMovieLoftViewRead.IValues = {
        extents: [rx, rz, rx, rz],
        shoulders: [0.5, 0.5, 0.5, 0.5],
      };
      for (const component of [0, 1] as const) {
        const limit: number = component === 0 ? rx : rz;
        for (const half of [1, -1] as const) {
          const target: number = 0.5 * limit;
          const loc = AutoMovieGeometryNativeCoordinate.locate(
            inputs,
            component,
            half,
            target,
          );
          assert.equal(loc.success, true);
          if (loc.success) {
            assert.ok(Math.abs(loc.value.point[component] - target) <= 1e-10 * scale);
            const other: 0 | 1 = component === 0 ? 1 : 0;
            assert.ok(loc.value.point[other] * half >= -1e-10 * scale);
          }
        }
        // Refusals: target outside reach and NaN target.
        assert.equal(
          AutoMovieGeometryNativeCoordinate.locate(inputs, component, 1, 2 * limit)
            .success,
          false,
        );
        assert.equal(
          AutoMovieGeometryNativeCoordinate.locate(inputs, component, 1, Number.NaN)
            .success,
          false,
        );
      }
    }
  });
});
