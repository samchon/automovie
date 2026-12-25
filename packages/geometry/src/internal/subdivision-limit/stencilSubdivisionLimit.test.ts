import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSubdivisionStencil } from "@automovie/interface";

import { stencilSubdivisionLimit } from "./stencilSubdivisionLimit";

/** The unit cube's six outward-wound quads over vertices 0-3 below and 4-7 above. */
const CUBE: number[][] = [
  [0, 3, 2, 1],
  [4, 5, 6, 7],
  [0, 1, 5, 4],
  [1, 2, 6, 5],
  [2, 3, 7, 6],
  [3, 0, 4, 7],
];

function row(
  stencil: IAutoMovieSubdivisionStencil,
  i: number,
): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let k: number = stencil.offsets[i]!; k < stencil.offsets[i + 1]!; ++k)
    out.push([stencil.indices[k]!, stencil.weights[k]!]);
  return out.sort((a, b): number => a[0] - b[0]);
}

function assertRows(
  actual: Array<[number, number]>,
  expected: Array<[number, number]>,
  what: string,
): void {
  assert.equal(actual.length, expected.length, what);
  for (let i: number = 0; i < actual.length; ++i) {
    assert.equal(actual[i]![0], expected[i]![0], `${what}[${i}] index`);
    assert.ok(
      Math.abs(actual[i]![1] - expected[i]![1]) <= 1e-15,
      `${what}[${i}] weight: ${actual[i]![1]} vs ${expected[i]![1]}`,
    );
  }
}

describe("stencilSubdivisionLimit", () => {
  test("weights an open quad's corners by the boundary cubic B-spline rule", () => {
    const stencil: IAutoMovieSubdivisionStencil = stencilSubdivisionLimit(
      [[0, 1, 2, 3]],
      4,
    );
    assert.equal(stencil.count, 4);
    assert.deepEqual([...stencil.offsets], [0, 3, 6, 9, 12]);
    // Each corner's two boundary neighbours weigh 1 / 6 and itself 4 / 6.
    assertRows(
      row(stencil, 0),
      [
        [0, 4 / 6],
        [1, 1 / 6],
        [3, 1 / 6],
      ],
      "corner 0",
    );
    assertRows(
      row(stencil, 2),
      [
        [1, 1 / 6],
        [2, 4 / 6],
        [3, 1 / 6],
      ],
      "corner 2",
    );
  });

  test("weights a closed valence-three vertex by the interior rule", () => {
    const stencil: IAutoMovieSubdivisionStencil = stencilSubdivisionLimit(
      CUBE,
      8,
    );
    // n = 3: itself n^2, each edge neighbour 4 and each diagonal 1, over n(n + 5) = 24.
    const expected: Array<[number, number]> = [
      [0, 9 / 24],
      [1, 4 / 24],
      [2, 1 / 24],
      [3, 4 / 24],
      [4, 4 / 24],
      [5, 1 / 24],
      [7, 1 / 24],
    ];
    row(stencil, 0).forEach(([index, weight], k: number): void => {
      assert.equal(index, expected[k]![0]);
      assert.ok(Math.abs(weight - expected[k]![1]) <= 1e-15);
    });
  });

  test("pins a vertex with three infinitely sharp creases as a corner", () => {
    const seen = new Set<string>();
    const creases: Array<{ from: number; to: number; sharpness: number }> = [];
    for (const face of CUBE)
      for (let k: number = 0; k < 4; ++k) {
        const a = face[k]!;
        const b = face[(k + 1) % 4]!;
        const key = `${Math.min(a, b)},${Math.max(a, b)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        creases.push({ from: a, to: b, sharpness: Infinity });
      }
    const stencil = stencilSubdivisionLimit(CUBE, 8, creases);
    assertRows(row(stencil, 0), [[0, 1]], "pinned corner");
  });

  test("refuses a non-quad, an out-of-range index, an isolated vertex and a pinched corner", () => {
    assert.throws(() => stencilSubdivisionLimit([[0, 1, 2]], 3), /fit face 0 is not a quad/);
    // An out-of-range index refuses by name wherever it sits in the quad,
    // including as the far end of the first edge that reaches it.
    assert.throws(
      () => stencilSubdivisionLimit([[0, 1, 2, 9]], 4),
      /face 0 corner 3 must index a cage vertex/,
    );
    assert.throws(
      () => stencilSubdivisionLimit([[0, -1, 2, 3]], 4),
      /face 0 corner 1 must index a cage vertex/,
    );
    assert.throws(
      () => stencilSubdivisionLimit([[0, 1, 2, 3]], 5),
      /vertex 4 belongs to no face/,
    );
    // Two quads touching only at vertex 0 give it four boundary edges.
    assert.throws(
      () =>
        stencilSubdivisionLimit(
          [
            [0, 1, 2, 3],
            [0, 4, 5, 6],
          ],
          7,
        ),
      /vertex 0 joins more than one fan of faces/,
    );
  });
});
