import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieBicubicAtlasGeometry, IAutoMovieVector3 } from "@automovie/interface";

import { makeRng } from "../test/engine/makeRng";
import { seededPlacement } from "../test/engine/seededPlacement";
import { realizeBicubicAtlas64 } from "./realizeBicubicAtlas64";

/** The four cubic Bernstein weights. */
function weights(t: number): number[] {
  const s: number = 1 - t;
  return [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
}

/** The place of a bicubic field, summed over its sixteen controls. */
function field(controls: readonly IAutoMovieVector3[], u: number, v: number): number[] {
  const [across, up]: number[][] = [weights(u), weights(v)];
  return (["x", "y", "z"] as const).map((axis: "x" | "y" | "z"): number =>
    controls.reduce(
      (sum: number, p: IAutoMovieVector3, i: number): number => sum + across![i % 4]! * up![Math.floor(i / 4)]! * p[axis],
      0,
    ),
  );
}

describe("the triangles of a curved bicubic patch", () => {
  test("cover the patch and stay within the declared deviation wherever it stands", () => {
    for (const seed of [1, 2, 3])
      for (const factor of [1e-3, 1, 1e3]) {
        const rng: () => number = makeRng(seed);
        const { place } = seededPlacement(rng, factor);
        const controls: IAutoMovieVector3[] = Array.from({ length: 16 }, (_: unknown, i: number): IAutoMovieVector3 =>
          place({ x: (i % 4) / 3, y: Math.floor(i / 4) / 3, z: 0.4 * rng() - 0.2 }),
        );
        const recipe: IAutoMovieBicubicAtlasGeometry = {
          type: "bicubic-atlas",
          topologyDomain: "curved",
          controls,
          patches: [{ id: "curved", controlIds: controls.map((_: IAutoMovieVector3, i: number): number => i) }],
          tolerance: 0.01 * factor,
          maxCells: 65536,
          maxVertices: 1048576,
        };
        const realized = realizeBicubicAtlas64(recipe, { retainTriangleParameters: true });
        assert.ok(realized.success);
        const { mesh, triangleParameters: uv, approximationQualified, primitiveRanges } = realized.value;
        assert.ok(approximationQualified);
        // One flat cell cannot follow this patch.
        assert.ok(primitiveRanges.length > 1);
        const indices: number[] = Array.from(mesh.indices!);
        let covered: number = 0;
        let worst: number = 0;
        for (let t: number = 0; t < indices.length; t += 3) {
          const corner = (k: number): number[] => [uv![2 * (t + k)]!, uv![2 * (t + k) + 1]!];
          const [a, b, c]: number[][] = [corner(0), corner(1), corner(2)];
          covered += Math.abs((b![0]! - a![0]!) * (c![1]! - a![1]!) - (b![1]! - a![1]!) * (c![0]! - a![0]!)) / 2;
          for (let i: number = 0; i <= 6; ++i)
            for (let j: number = 0; j <= 6 - i; ++j) {
              const w: number[] = [i / 6, j / 6, (6 - i - j) / 6];
              const at = (n: number): number => w[0]! * a![n]! + w[1]! * b![n]! + w[2]! * c![n]!;
              const wanted: number[] = field(controls, at(0), at(1));
              const flat: number[] = [0, 1, 2].map((axis: number): number =>
                w.reduce((sum: number, share: number, k: number): number => sum + share * mesh.positions[3 * indices[t + k]! + axis]!, 0),
              );
              worst = Math.max(worst, Math.hypot(...flat.map((value: number, axis: number): number => value - wanted[axis]!)));
            }
        }
        // The triangles fill the unit square of the parameters.
        assert.ok(Math.abs(covered - 1) <= 1e-9, `seed ${seed}, size ${factor}: covers ${covered}`);
        assert.ok(worst <= recipe.tolerance, `seed ${seed}, size ${factor}: ${worst} is above ${recipe.tolerance}`);
      }
  });
});
