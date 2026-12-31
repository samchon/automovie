import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { contourStripOracle } from "../../test/engine/contourStripOracle";
import { countLeastUnits } from "../../test/engine/countLeastUnits";
import { makeRng } from "../../test/engine/makeRng";
import { computeContourNormals64 } from "./computeContourNormals64";

/** Unit sum of the area vectors of faces that all start at the first point, from whole numbers. */
function exactNormal(
  points: readonly AutoMovieVector3Tuple[],
  faces: readonly (readonly [number, number, number])[],
): number[] {
  const whole: bigint[][] = points.map((point) => point.map(countLeastUnits));
  const sum: bigint[] = [0n, 0n, 0n];
  for (const [o, a, b] of faces)
    for (let k: number = 0; k < 3; ++k) {
      const [y, z] = [(k + 1) % 3, (k + 2) % 3];
      const edge = (at: number, axis: number): bigint => whole[at]![axis]! - whole[o]![axis]!;
      sum[k] = sum[k]! + edge(a, y) * edge(b, z) - edge(a, z) * edge(b, y);
    }
  // Sixty-four leading bits of the largest component are enough for a direction.
  const bits: number = Math.max(...sum.map((value) => (value < 0n ? -value : value).toString(2).length));
  const leading: number[] = sum.map((value) => Number(value >> BigInt(Math.max(0, bits - 64))));
  const length: number = Math.hypot(...leading);
  return leading.map((value) => value / length);
}

describe("computeContourNormals64", () => {
  test("normalizes the area vector of a counter-clockwise face at each corner", () => {
    assert.deepEqual(
      computeContourNormals64(
        [
          [0, 0, 0],
          [2, 0, 0],
          [0, 3, 0],
          [9, 9, 9],
        ],
        [[0, 1, 2]],
      ),
      [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0],
    );
  });

  test("weights faces by area before normalizing", () => {
    // Two faces at the shared vertex 0: area vectors (0, 0, 4) and (0, -8, 0)
    // sum to (0, -8, 4), whose unit is (0, -2, 1) / sqrt 5.
    const normals = computeContourNormals64(
      [
        [0, 0, 0],
        [2, 0, 0],
        [0, 2, 0],
        [0, 0, 4],
      ],
      [
        [0, 1, 2],
        [0, 1, 3],
      ],
    );
    const root: number = Math.sqrt(5);
    assert.ok(Math.abs(normals[1]! + 2 / root) < 1e-15);
    assert.ok(Math.abs(normals[2]! - 1 / root) < 1e-15);
  });

  test("keeps a zero vector where opposite faces cancel", () => {
    const normals = computeContourNormals64(
      [
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
      ],
      [
        [0, 1, 2],
        [0, 2, 1],
      ],
    );
    assert.deepEqual(normals, [0, 0, 0, 0, 0, 0, 0, 0, 0]);
  });

  test("keeps the exact direction where areas nearly cancel and where edges of any size meet", () => {
    // Half a unit of a binary32 normal, once for the sum and once for the rest.
    const tolerance: number = 2 ** -23;
    const misses = (points: AutoMovieVector3Tuple[], faces: [number, number, number][], normals: readonly number[]): boolean => {
      const expected: number[] = exactNormal(points, faces);
      return expected.some((value, axis) => Math.abs(normals[axis]! - value) > tolerance);
    };
    const random = makeRng(11);
    const point = (size: number): AutoMovieVector3Tuple => [size * (random() - 0.5), size * (random() - 0.5), size * (random() - 0.5)];
    let missed: number = 0;
    for (let round: number = 0; round < 40; ++round) {
      // The second face runs back over the first one, a millionth of a millionth beside it.
      const [centre, a, b] = [point(1), point(1), point(1)];
      const beside: AutoMovieVector3Tuple = [a[0] + 1e-12 * random(), a[1] - 1e-12 * random(), a[2] + 1e-12 * random()];
      const points: AutoMovieVector3Tuple[] = [centre, a, b, beside];
      const faces: [number, number, number][] = [[0, 1, 2], [0, 2, 3]];
      assert.ok(!misses(points, faces, computeContourNormals64(points, faces)), `round ${round}`);
      const [p, q] = [contourStripOracle.normal([centre, a, b]), contourStripOracle.normal([centre, b, beside])];
      const plain: number[] = [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
      const length: number = Math.hypot(...plain);
      if (misses(points, faces, plain.map((value) => value / length))) ++missed;
    }
    assert.ok(missed > 0, "a rounded sum already gives every direction");
    for (const size of [2 ** -700, 2 ** -460, 2 ** 494, 2 ** 700]) {
      const points: AutoMovieVector3Tuple[] = [[0, 0, 0], point(1), point(1), point(size), point(size)];
      const faces: [number, number, number][] = [[0, 1, 2], [0, 3, 4], [0, 2, 3]];
      assert.ok(!misses(points, faces, computeContourNormals64(points, faces)), `size ${size}`);
    }
  });

  test("reads each triangle corner once without duplicate base-vertex fetches or tuple allocations (NM79)", () => {
    const rawVertices: [number, number, number][] = Array.from(
      { length: 24 },
      (_: unknown, i: number) => [i, (i % 3) * 2, Math.floor(i / 3)],
    );
    const triangles: [number, number, number][] = Array.from(
      { length: 60 },
      (_: unknown, i: number) => [i % 20, (i + 1) % 20, (i + 2) % 20],
    );
    let vertexReads: number = 0;
    const vertices = new Proxy(rawVertices, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) vertexReads += 1;
        return Reflect.get(target, prop, receiver);
      },
    });
    const normals = computeContourNormals64(vertices, triangles);
    assert.equal(normals.length, rawVertices.length * 3);
    // 3 corner reads per triangle = 180 (vs 4*60 + 24 = 264 before).
    assert.ok(
      vertexReads <= 3 * triangles.length,
      `expected <= ${3 * triangles.length} vertex reads, got ${vertexReads}`,
    );
  });
});
