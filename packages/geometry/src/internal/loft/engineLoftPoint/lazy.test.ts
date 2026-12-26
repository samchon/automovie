import assert from "node:assert/strict";
import { requireGeometryValue } from "../../test/engine/geometry/requireGeometryValue";
import { describe, test } from "vitest";

import { lazy } from "./lazy";
import { whole } from "./whole";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

// A spline chain of order 4 whose section is the fixed point (2, -5) at every station.
const layer = (y: number, lift?: number[]): IAutoMovieLoftChain.ILayer => ({
  y,
  coefficients: [2, 2, 2, 2, -5, -5, -5, -5],
  slopes: [0, 0, 0, 0, 0, 0, 0, 0],
  ...(lift === undefined ? {} : { lift, liftSlopes: [0, 0, 0, 0] }),
});
const chain = (lift?: number[]): IAutoMovieLoftChain => ({
  name: "column",
  basis: "spline",
  order: 4,
  rule: "polar",
  samples: 4,
  layers: [layer(0, lift), layer(10, lift)],
});
const near = (actual: readonly number[], expected: readonly number[]): void =>
  actual.forEach((x, i) => assert.ok(Math.abs(x - expected[i]!) < 1e-12, `${i}: ${x} vs ${expected[i]}`));

describe("lazy", () => {
  test("places the section in the station's horizontal frame at every phase", () => {
    const read = requireGeometryValue(lazy(chain(), 3.5));
    for (const t of [0, 1.2, 4, -2]) near(requireGeometryValue(read(t)), [2, 3.5, -5]);
  });

  test("raises a lifted section along the frame normal", () => {
    // The frame (x, z) has normal v × u = +y; a constant lift of 1.5 moves the point by 1.5 along it.
    near(requireGeometryValue(requireGeometryValue(lazy(chain([1.5, 1.5, 1.5, 1.5]), 3.5))(0.7)), [2, 5, -5]);
  });

  test("lies half-way between two layers where the Hermite law of its declarations puts it", () => {
    // All controls of a coordinate are equal, so every phase reads one point. x goes from 2 to 4 over H = 10.
    const at = (y: number, x: number, slope: number, curvature?: number): IAutoMovieLoftChain.ILayer => ({
      y,
      coefficients: [x, x, x, x, -5, -5, -5, -5],
      slopes: [slope, slope, slope, slope, 0, 0, 0, 0],
      ...(curvature === undefined ? {} : { curvatures: [curvature, curvature, curvature, curvature, 0, 0, 0, 0] }),
    });
    const read = (layers: IAutoMovieLoftChain.ILayer[]): readonly number[] =>
      requireGeometryValue(requireGeometryValue(lazy({ ...chain(), layers }, 5))(0.7));
    // Cubic: the mean 3 and H / 8 of the slope 0.8.
    near(read([at(0, 2, 0.8), at(10, 4, 0)]), [4, 5, -5]);
    // Quintic: the mean 3, 5 H / 32 of the slope 0.64 and H^2 / 64 of the curvature 0.64.
    near(read([at(0, 2, 0.64, 0.64), at(10, 4, 0, 0)]), [5, 5, -5]);
    // A lift of 2 in the upper layer alone is half of it here, along +y.
    const lifted = { ...at(10, 4, 0), lift: [2, 2, 2, 2], liftSlopes: [0, 0, 0, 0] };
    near(read([at(0, 2, 0.8), lifted]), [4, 6, -5]);
  });

  test("reads the points of the whole rows bit for bit under every law between two layers", () => {
    const order = 8;
    // Uneven controls, so that no two entries of a row are alike.
    const row = (length: number, scale: number, seed: number): number[] =>
      Array.from({ length }, (_, k) => (scale * (((k + seed) * (k + 3)) % 11)) / 7);
    const flat = (y: number, seed: number): IAutoMovieLoftChain.ILayer => ({
      y,
      coefficients: row(2 * order, 5, seed),
      slopes: row(2 * order, 0.1, seed + 1),
    });
    // The frame turns about the z axis from one layer to the next.
    const curved = (y: number, seed: number, cos: number, sin: number): IAutoMovieLoftChain.ILayer => ({
      ...flat(y, seed),
      curvatures: row(2 * order, 0.01, seed + 2),
      frame: { origin: [0.3, y, 0.1], u: [cos, sin, 0], v: [0, 0, 1] },
      frameSlopes: { origin: [0.01, 1, 0], u: [-0.02 * sin, 0.02 * cos, 0], v: [0, 0, 0] },
      frameCurvatures: { origin: [0, 0, 0.001], u: [0, 0, 0], v: [0, 0, 0] },
    });
    const laws: Record<string, IAutoMovieLoftChain.ILayer[]> = {
      cubic: [flat(0, 1), flat(10, 4)],
      quintic: [curved(0, 1, 1, 0), curved(10, 4, 0.96, 0.28)],
      "lifted in one layer": [
        flat(0, 1),
        { ...flat(10, 4), lift: row(order, 1, 2), liftSlopes: row(order, 0.1, 5) },
      ],
    };
    for (const [name, layers] of Object.entries(laws)) {
      const source: IAutoMovieLoftChain = { ...chain(), name, order, layers };
      for (const station of [3.7, 10]) {
        const few = requireGeometryValue(lazy(source, station));
        const all = requireGeometryValue(whole(source, station));
        // Before the start of the turn, between two controls and past the end of the turn.
        for (const phase of [-0.4, 2.1, 6.9])
          assert.deepEqual(
            requireGeometryValue(few(phase)),
            requireGeometryValue(all(phase)),
            `${name} at ${station}, ${phase}`,
          );
      }
    }
  });
});
