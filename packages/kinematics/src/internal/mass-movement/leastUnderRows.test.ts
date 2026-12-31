import { AutoMovieGeometryMath } from "@automovie/geometry";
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
        const { status, primal } = AutoMovieGeometryMath.solveQuadraticProgram({ diagonal, linear: diagonal.map(() => 0), rows });
        const found = leastUnderRows(diagonal, rows);
        assert.equal(typeof found === "string" ? found : 1, status === 2 ? "none" : status, `at ${x}, ${z}`);
        if (typeof found === "string") continue;
        ++borne;
        for (const [corner, part] of found.entries())
          assert.ok(Math.abs(part - primal[corner]!) < 1e-6, `corner ${corner} at ${x}, ${z}: ${part} for ${primal[corner]!}`);
      }
    assert.ok(borne > 15, `${borne} places`);
  });

  test("a load beside the soles is borne by none, and a row that is said twice changes nothing", () => {
    const diagonal: number[] = CORNERS.map(() => 8);
    assert.equal(leastUnderRows(diagonal, bear(0.2, 0)), "none");
    const rows: readonly IAutoMovieQuadraticRow[] = bear(0.05, 0.02);
    const [once, twice] = [leastUnderRows(diagonal, rows), leastUnderRows(diagonal, [rows[0]!, ...rows])];
    assert.ok(typeof once !== "string" && typeof twice !== "string");
    for (const [corner, part] of once.entries()) assert.ok(Math.abs(part - twice[corner]!) < 1e-10);
    const other: IAutoMovieQuadraticRow = { ...rows[0]!, lower: 1.1, upper: 1.1 };
    assert.equal(leastUnderRows(diagonal, [other, ...rows]), "none");
  });

  test("forces that push between a floor and a wall inside of their friction are those of the whole program", () => {
    // Two soles on the floor and a hand on a wall, each with four corners and 16 planes around every cone.
    const corners = [
      ...CORNERS.map(([x, z]) => ({ at: [x, -1, z] as const, up: [0, 1, 0] as const, aside: [[1, 0, 0], [0, 0, 1]] as const })),
      ...[-0.05, 0.05].flatMap((x) => [0.2, 0.35].map((y) => ({
        at: [x, y, 0.4] as const, up: [0, 0, -1] as const, aside: [[1, 0, 0], [0, 1, 0]] as const,
      }))),
    ];
    const diagonal: number[] = corners.flatMap(() => [8, 8, 8]);
    const all: number[] = diagonal.map((_, index) => index);
    const even = (weights: number[], amount: number): IAutoMovieQuadraticRow => ({ indices: all, weights, lower: amount, upper: amount });
    const axes: readonly (0 | 1 | 2)[] = [0, 1, 2];
    const slopes: IAutoMovieQuadraticRow[] = corners.flatMap(({ up, aside: [a, b] }, corner) => [
      { indices: axes.map((axis) => 3 * corner + axis), weights: [...up], lower: 0, upper: null },
      ...Array.from({ length: 16 }, (_, k): IAutoMovieQuadraticRow => {
        const angle: number = (k * Math.PI) / 8;
        return {
          indices: axes.map((axis) => 3 * corner + axis),
          weights: axes.map((axis) => AutoMovieGeometryMath.cos(angle) * a[axis]! + AutoMovieGeometryMath.sin(angle) * b[axis]! - 0.6 * up[axis]!),
          lower: null, upper: 0,
        };
      }),
    ]);
    let borne: number = 0;
    for (const push of [-0.1, 0, 0.15])
      for (const place of [-0.3, 0, 0.1, 0.16, 0.22]) {
        // The load goes through a place over the floor, about the mean height of the mass.
        const demand: readonly number[] = [0, 1, push, -place, 0, 0];
        const rows: IAutoMovieQuadraticRow[] = [
          ...axes.map((axis) => even(corners.flatMap(() => axes.map((one) => (one === axis ? 1 : 0))), demand[axis]!)),
          ...axes.map((axis) => even(corners.flatMap(({ at }) => axes.map((one) => {
            const [next, last] = [(axis + 1) % 3, (axis + 2) % 3];
            return one === last ? at[next]! : one === next ? -at[last]! : 0;
          })), demand[3 + axis]!)),
          ...slopes,
        ];
        const found = leastUnderRows(diagonal, rows);
        const { status, primal } = AutoMovieGeometryMath.solveQuadraticProgram({ diagonal, linear: diagonal.map(() => 0), rows });
        assert.equal(typeof found === "string" ? found : 1, status === 2 ? "none" : status, `push ${push} at ${place}`);
        if (typeof found === "string") continue;
        ++borne;
        for (const [index, force] of found.entries())
          assert.ok(Math.abs(force - primal[index]!) < 1e-6, `push ${push} at ${place}, ${index}: ${force} for ${primal[index]!}`);
      }
    assert.ok(borne > 5 && borne < 15, `${borne} loads`);
  });
});
