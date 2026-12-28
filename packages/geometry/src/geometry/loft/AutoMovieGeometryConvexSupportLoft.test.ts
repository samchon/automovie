import type { IAutoMovieRealizeConvexSupportLoft } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryConvexSupportLoft } from "./AutoMovieGeometryConvexSupportLoft";

describe("AutoMovieGeometryConvexSupportLoft", (): void => {
  test("verifies ConvexSupportLoft.isValidControls and realize across scales, frames and refusals", (): void => {
    const validControls: IAutoMovieRealizeConvexSupportLoft.IControls = {
      tolerance: 1e-6,
      maxPlanes: 4,
      maxEvents: 0,
      maxCells: 16,
      maxVertices: 64,
      minimumDirectionSine: 1e-6,
    };
    assert.equal(AutoMovieGeometryConvexSupportLoft.isValidControls(validControls), true);
    // Refusals on controls: no tolerance, a fractional budget, a direction sine of one.
    assert.equal(
      AutoMovieGeometryConvexSupportLoft.isValidControls({ ...validControls, tolerance: 0 }),
      false,
    );
    assert.equal(
      AutoMovieGeometryConvexSupportLoft.isValidControls({
        ...validControls,
        maxPlanes: 4.5,
      }),
      false,
    );
    assert.equal(
      AutoMovieGeometryConvexSupportLoft.isValidControls({
        ...validControls,
        minimumDirectionSine: 1,
      }),
      false,
    );

    for (const scale of [0.25, 4]) {
      const input: IAutoMovieRealizeConvexSupportLoft.IInput = {
        loft: {
          planes: [
            { id: "px", normal: [1, 0] },
            { id: "pz", normal: [0, 1] },
            { id: "nx", normal: [-1, 0] },
            { id: "nz", normal: [0, -1] },
          ],
          spans: [
            {
              interval: { lowerY: scale, upperY: 4 * scale },
              offsets: [
                [2 * scale, 2 * scale, 2 * scale, 2 * scale],
                [scale, scale, scale, scale],
                [scale, scale, scale, scale],
                [scale, scale, scale, scale],
              ],
            },
          ],
        },
        topologyDomain: `prism-${scale}`,
        tolerance: 1e-6 * scale,
        maxPlanes: 4,
        maxEvents: 0,
        maxCells: 16,
        maxVertices: 64,
        minimumDirectionSine: 1e-6,
      };
      const realized = AutoMovieGeometryConvexSupportLoft.realize(input);
      assert.equal(realized.success, true);
      if (realized.success) assert.equal(realized.value.mesh.indices!.length / 3, 8);

      const extent = (positions: ArrayLike<number>): number[][] =>
        [0, 1, 2].map((axis) => {
          const values = Array.from(positions).filter((_, i) => i % 3 === axis).map((value) => value / scale);
          return [Math.min(...values), Math.max(...values)];
        });
      assert.deepEqual(extent(realized.value.mesh.positions), [[-1, 2], [1, 4], [-1, 1]]);

      // Rotated authored frame along +X.
      const rotated = AutoMovieGeometryConvexSupportLoft.realize({
        ...input,
        frames: [
          { origin: [0, 0, 0], n: [-1, 0, 0], u: [0, -1, 0], v: [0, 0, 1] },
          { origin: [3 * scale, 0, 0], n: [-1, 0, 0], u: [0, -1, 0], v: [0, 0, 1] },
        ],
      });
      assert.equal(rotated.success, true);
      assert.deepEqual(extent(rotated.value.mesh.positions), [[0, 3], [-2, 1], [-1, 1]]);

      // Refusal: unbounded plane directions (all in one half-plane).
      const unbounded = AutoMovieGeometryConvexSupportLoft.realize({
        ...input,
        loft: {
          ...input.loft,
          planes: [
            { id: "a", normal: [1, 0] },
            { id: "b", normal: [1, 0.5] },
            { id: "c", normal: [1, 1] },
            { id: "d", normal: [0.5, 1] },
          ],
        },
      });
      assert.equal(unbounded.success, false);
    }
  });
});
