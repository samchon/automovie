import type { IAutoMovieEnvironmentGroundGeometry } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { boundGround } from "./boundGround";

test("boundGround bounds shaped terrain relief across base plane, lines, grid, noise and beds", (): void => {
  const boundary = [
    { x: -10, z: -5 },
    { x: 10, z: -5 },
    { x: 10, z: 5 },
    { x: -10, z: 5 },
  ] as const;
  const base = { kind: "plane" as const, originHeight: 1, slopeX: 0.1, slopeZ: 0 };
  const extent = { minX: -10, maxX: 10, minZ: -5, maxZ: 5 };
  const make = (
    relief: Extract<IAutoMovieEnvironmentGroundGeometry["rule"], { readonly kind: "graded" }>["relief"],
    beds: Extract<IAutoMovieEnvironmentGroundGeometry["rule"], { readonly kind: "graded" }>["beds"] = [],
  ): IAutoMovieEnvironmentGroundGeometry => ({
    boundary,
    rule: { kind: "graded", extent, relief, beds },
  });

  // Base plane + line peak + grid valley without noise.
  const withoutNoise = boundGround(
    make({
      kind: "shaped",
      base,
      order: "shapes-then-noise",
      lines: [
        {
          points: [{ x: 0, z: -2 }, { x: 0, z: 2 }],
          heights: [4.5, 3.0],
          falloffWidth: 1,
        },
      ],
      grid: {
        originX: 0,
        originZ: 0,
        minX: -2,
        maxX: 2,
        minZ: -2,
        maxZ: 2,
        cols: 2,
        rows: 2,
        heights: [-2.5, 0, 1, 2],
      },
    }),
  );
  assert.deepEqual(Array.from(withoutNoise.least), [-10, -2.5, -5]);
  assert.deepEqual(Array.from(withoutNoise.most), [10, 4.5, 5]);

  // Adding noise widens the vertical bounds symmetrically by sqrt(2) * |amplitude|; a lower bed still lowers the min.
  const amp = 0.5;
  const withNoise = boundGround(
    make(
      {
        kind: "shaped",
        base,
        order: "noise-then-shapes",
        lines: [{ points: [{ x: 0, z: 0 }, { x: 1, z: 0 }], heights: [4.5, 4.5], falloffWidth: 1 }],
        noise: { kind: "noise", seed: 1, scale: 4, amplitude: -amp, mean: 0 },
      },
      [
        {
          id: "pit",
          polygon: [{ x: -1, z: -1 }, { x: 1, z: -1 }, { x: 1, z: 1 }, { x: -1, z: 1 }],
          height: { kind: "plane", originHeight: -6, slopeX: 0, slopeZ: 0 },
          cut: 1,
          fill: 1,
        },
      ],
    ),
  );
  const spread = Math.SQRT2 * amp;
  assert.equal(withNoise.least[1], -6);
  assert.ok(Math.abs(withNoise.most[1]! - (4.5 + spread)) < 1e-12);
});
