import type { AutoMovieVector2Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { joinConvexPieces } from "./joinConvexPieces";
import { triangulatePlanarGraph } from "./triangulatePlanarGraph";

const piecesOf = (points: readonly AutoMovieVector2Tuple[]): number[][] =>
  joinConvexPieces(
    points,
    triangulatePlanarGraph(points, points.map((_, i) => [i, (i + 1) % points.length])).triangles.flat(),
  );

/** Check that every corner of every piece turns left, and give the area of all. */
function measure(points: readonly AutoMovieVector2Tuple[], pieces: readonly (readonly number[])[]): number {
  let area: number = 0;
  for (const piece of pieces)
    piece.forEach((corner, k): void => {
      const [a, b, c] = [corner, piece[(k + 1) % piece.length]!, piece[(k + 2) % piece.length]!].map((v) => points[v]!) as [AutoMovieVector2Tuple, AutoMovieVector2Tuple, AutoMovieVector2Tuple];
      assert.ok((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 0, piece.join());
      area += (a[0] * b[1] - a[1] * b[0]) / 2;
    });
  return area;
}

describe("joinConvexPieces", (): void => {
  test("gives a convex outline back whole", (): void => {
    const points: AutoMovieVector2Tuple[] = [[0, 0], [3, -1], [5, 1], [4, 4], [1, 4]];
    assert.deepEqual(piecesOf(points).map((piece) => [...piece].sort((a, b) => a - b)), [[0, 1, 2, 3, 4]]);
  });

  test("keeps at most two cuts for one corner that is not convex", (): void => {
    const points: AutoMovieVector2Tuple[] = [[0, 0], [4, 0], [4, 1], [1, 1], [1, 3], [0, 3]];
    const pieces: number[][] = piecesOf(points);
    assert.ok(pieces.length === 2 || pieces.length === 3);
    assert.equal(measure(points, pieces), 6);
  });

  test("keeps a corner on a straight side without making a piece that is straight there", (): void => {
    const points: AutoMovieVector2Tuple[] = [[0, 0], [2, 0], [4, 0], [4, 4], [0, 4]];
    const pieces: number[][] = piecesOf(points);
    assert.equal(measure(points, pieces), 16);
    assert.ok(pieces.flat().includes(1));
  });

  test("decomposes large non-convex rings into strictly convex area-preserving pieces", (): void => {
    for (const teeth of [16, 32]) {
      const points: AutoMovieVector2Tuple[] = Array.from({ length: teeth * 2 }, (_, i): AutoMovieVector2Tuple => {
        const angle: number = (2 * Math.PI * i) / (teeth * 2);
        const r: number = i % 2 === 0 ? 5 : 3;
        return [r * Math.cos(angle), r * Math.sin(angle)];
      });
      const pieces: number[][] = piecesOf(points);
      assert.ok(pieces.length > 0 && pieces.length <= teeth * 2);
      let expectedArea: number = 0;
      for (let i: number = 0; i < points.length; ++i) {
        const a = points[i]!;
        const b = points[(i + 1) % points.length]!;
        expectedArea += (a[0] * b[1] - a[1] * b[0]) / 2;
      }
      assert.ok(Math.abs(measure(points, pieces) - expectedArea) <= 1e-9);
    }
  });
});
