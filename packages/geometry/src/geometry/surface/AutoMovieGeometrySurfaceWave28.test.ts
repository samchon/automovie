import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieLoftChain } from "../loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftViewRead } from "../loft/IAutoMovieLoftViewRead";
import { AutoMovieGeometryNativeCoordinate } from "./AutoMovieGeometryNativeCoordinate";
import { AutoMovieGeometrySeamStation } from "./AutoMovieGeometrySeamStation";

describe("AutoMovieGeometrySeamStation.continuous & NativeCoordinate.locate",(): void => {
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
        // Refusal: target outside reach.
        assert.equal(
          AutoMovieGeometryNativeCoordinate.locate(inputs, component, 1, 2 * limit)
            .success,
          false,
        );
      }
    }
  });
});
