import assert from "node:assert/strict";
import { test } from "vitest";

import type { ICageDart } from "./ICageDart";
import { weighCageDart } from "./weighCageDart";

const mean = (values: readonly number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length;

test("the limit of a vertex where a crease ends is where many explicit steps take it", () => {
  for (const n of [3, 4, 5, 7]) for (const sharp of [0, n - 1]) {
    // Vertex 0 has its neighbours 1 to n in order round it, and the far corners of its faces after them.
    const quads: Int32Array = Int32Array.from(Array.from({ length: n }, (_, i) => {
      const quad: number[] = [0, 1 + i, 1 + n + i, 1 + (i + 1) % n];
      // Every other face starts at its far corner.
      return i % 2 ? [...quad.slice(2), ...quad.slice(0, 2)] : quad;
    }).flat());
    // The neighbours and the faces are listed in an order of their own.
    const spokes: number[] = Array.from({ length: n }, (_, i) => (2 * i) % n + (n % 2 === 0 && 2 * i >= n ? 1 : 0));
    const faces: number[] = [...spokes].reverse();
    const weights: ICageDart = weighCageDart(0, 1 + sharp, spokes.map((i) => 1 + i), faces, quads);

    // One coordinate of each vertex.
    let middle: number = 0.4;
    let ends: number[] = Array.from({ length: n }, (_, i) => (i * i) % 5 - 1.5);
    let corners: number[] = Array.from({ length: n }, (_, i) => 2 - (3 * i) % 4);
    const centres = (): number[] => corners.map((corner, i) => (middle + ends[i]! + corner + ends[(i + 1) % n]!) / 4);
    const first: number[] = centres();
    const limit: number = weights.center * middle +
      spokes.reduce((sum, i, k) => sum + weights.neighbors[k]! * ends[i]!, 0) +
      faces.reduce((sum, i, k) => sum + weights.faces[k]! * first[i]!, 0);
    const smooth: number = (n * n * middle + 4 * n * mean(ends) + n * mean(corners)) / (n * (n + 5));

    for (let step: number = 0; step < 200; ++step) {
      const points: number[] = centres();
      const moved: number = (mean(points) + 2 * mean(ends.map((end) => (middle + end) / 2)) + (n - 3) * middle) / n;
      ends = ends.map((end, i) => i === sharp
        ? (middle + end) / 2
        : (middle + end + points[i]! + points[(i + n - 1) % n]!) / 4);
      corners = points;
      middle = moved;
    }
    assert.ok(Math.abs(limit - middle) < 1e-12, `${n} faces: ${limit} instead of ${middle}`);
    // The limit without the crease lies elsewhere.
    assert.ok(Math.abs(smooth - middle) > 1e-3, `${n} faces: ${smooth} and ${middle}`);
  }
});
