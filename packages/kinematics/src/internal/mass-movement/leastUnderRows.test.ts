import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieQuadraticRow } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { leastUnderRows } from "./leastUnderRows";

/** Corners of two soles, metres from the middle between them. */
const CORNERS: readonly (readonly [x: number, z: number])[] = [-0.1, 0.1].flatMap((side) =>
  [[-0.04, -0.12], [0.04, -0.12], [0.04, 0.12], [-0.04, 0.12]].map(([x, z]): [number, number] => [side + x!, z!]),
);

/** Rows by which parts of a load on the corners stand at a place, each at least 0. */
function bear(x: number, z: number): readonly IAutoMovieQuadraticRow[] {
  const all: number[] = CORNERS.map((_, corner) => corner);
  return [
    { indices: all, weights: all.map(() => 1), lower: 1, upper: 1 },
    { indices: all, weights: CORNERS.map(([at]) => 10 * at), lower: 10 * x, upper: 10 * x },
    { indices: all, weights: CORNERS.map(([, at]) => 10 * at), lower: 10 * z, upper: 10 * z },
    ...all.map((corner): IAutoMovieQuadraticRow => ({ indices: [corner], weights: [1], lower: 0, upper: null })),
  ];
}

describe("leastUnderRows", () => {
  test("a load anywhere over two soles is shared as the whole program shares it", () => {
    const diagonal: number[] = CORNERS.map(() => 8);
    let borne: number = 0;
    for (const x of [-0.13, -0.09, -0.02, 0, 0.07, 0.13])
      for (const z of [-0.115, -0.06, 0, 0.03, 0.11]) {
        const rows: IAutoMovieQuadraticRow[] = [
          ...bear(x, z),
          { indices: [0, 1, 2, 3], weights: [1, 1, 1, 1], lower: 0.02, upper: 0.9 },
        ];
        const { status, primal } = Math3.solveQuadraticProgram({ diagonal, linear: diagonal.map(() => 0), rows });
        const found = leastUnderRows(diagonal, rows);
        assert.equal(found !== undefined, status === 1, `at ${x}, ${z}`);
        if (!found) continue;
        ++borne;
        for (const [corner, part] of found.entries())
          assert.ok(Math.abs(part - primal[corner]!) < 1e-6, `corner ${corner} at ${x}, ${z}: ${part} for ${primal[corner]!}`);
      }
    assert.ok(borne > 15, `${borne} places`);
  });

  test("a load beside the soles, and rows that say the same twice, have no answer here", () => {
    const diagonal: number[] = CORNERS.map(() => 8);
    assert.equal(leastUnderRows(diagonal, bear(0.2, 0)), undefined);
    const rows: readonly IAutoMovieQuadraticRow[] = bear(0, 0);
    assert.equal(leastUnderRows(diagonal, [rows[0]!, ...rows]), undefined);
  });
});
