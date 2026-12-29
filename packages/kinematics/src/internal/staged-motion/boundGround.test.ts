import type {
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieHeightRule,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { boundGround } from "./boundGround";

test("a translated plane keeps its height where opposing slopes cancel", () => {
  const x = 9007199254740992;
  const boundary = [{ x, z: x }, { x: x + 4, z: x }, { x: x + 4, z: x + 4 }, { x, z: x + 4 }];
  const box = boundGround({
    kind: "ground", spaceId: "yard", surfaceId: "ground", key: "translated",
    boundary, holes: [], rule: { kind: "plane", originHeight: 1, slopeX: 1, slopeZ: -1 },
  });
  assert.equal(box.least[1], -3);
  assert.equal(box.most[1], 5);
});

test("boundGround bounds shaped terrain relief across base plane, lines, grid, noise and beds", (): void => {
  const boundary = [
    { x: -10, z: -5 },
    { x: 10, z: -5 },
    { x: 10, z: 5 },
    { x: -10, z: 5 },
  ];
  const base: IAutoMovieHeightRule.IPlane = {
    kind: "plane",
    originHeight: 1,
    slopeX: 0.1,
    slopeZ: 0,
  };
  const extent: IAutoMovieHeightRule.IExtent = {
    x: -10,
    z: -5,
    width: 20,
    depth: 10,
  };
  const make = (
    relief: IAutoMovieHeightRule.IGraded["relief"],
    beds: IAutoMovieHeightRule.IBed[] = [],
  ): IAutoMovieEnvironmentGroundGeometry => ({
    kind: "ground",
    spaceId: "yard",
    surfaceId: "ground",
    key: "test-ground",
    boundary,
    holes: [],
    rule: { kind: "graded", extent, relief, beds, tolerance: 0.01 },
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
        noise: {
          kind: "noise",
          seed: "0123456789abcdef",
          originX: 0,
          originZ: 0,
          mean: 0,
          amplitude: -amp,
          wavelength: 4,
          octaves: 2,
          roughness: 0.5,
        },
      },
      [
        {
          polygon: [{ x: -1, z: -1 }, { x: 1, z: -1 }, { x: 1, z: 1 }, { x: -1, z: 1 }],
          height: { kind: "plane", originHeight: -6, slopeX: 0, slopeZ: 0 },
          margin: 0,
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
