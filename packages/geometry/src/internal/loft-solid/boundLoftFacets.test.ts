import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { listTestLofts } from "../test/loft-solid/listTestLofts";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { boundLoftFacets } from "./boundLoftFacets";
import { prepareLoftCurves } from "./prepareLoftCurves";
import { sampleLoftCharts } from "./sampleLoftCharts";

const { cos, hypot, sin } = AutoMovieGeometryMath;

/** Shares of the corners at which a triangle is measured. */
const SHARES: readonly (readonly [number, number, number])[] = [
  [0, 0, 1], [0, 1, 0], [1, 0, 0], [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1], [2, 1, 1], [1, 2, 1], [1, 1, 2],
].map(([a, b, c]) => [a! / (a! + b! + c!), b! / (a! + b! + c!), c! / (a! + b! + c!)]);

/**
 * Farthest that the triangles of every cell stand from the loft at the same chart, and the bound of that.
 *
 * @param parts Parts of every interval, along and round.
 */
function measure(sketch: ILoftSolidSketch, parts: readonly [number, number]): { miss: number; bound: number }[] {
  const curves = prepareLoftCurves(sketch);
  const bounds: Float64Array = boundLoftFacets(sketch, curves);
  const { phases, tips } = curves;
  const m: number = phases.length - 1;
  const [along, round]: readonly [number, number] = parts;
  return Array.from({ length: bounds.length / 5 }, (_, cell) => {
    const [i, j]: [number, number] = [Math.floor(cell / m) - (tips ? 1 : 0), cell % m];
    const chart = (r: number, c: number): [number, number] =>
      [i + r / along, (phases[j]! + c / round * (phases[j + 1]! - phases[j]!)) / phases[m]!];
    const triangles: [number, number][][] = [];
    for (let r: number = 0; r < along; ++r) for (let c: number = 0; c < round; ++c) triangles.push(
      [chart(r, c), chart(r, c + 1), chart(r + 1, c + 1)], [chart(r, c), chart(r + 1, c + 1), chart(r + 1, c)]);
    const mixed: number[] = triangles.flatMap((corners) => SHARES.flatMap((shares) =>
      [0, 1].map((a) => shares.reduce((sum, share, k) => sum + share * corners[k]![a]!, 0))));
    // Rounding may carry a mean past the ends of the chart.
    const sample = (charts: readonly number[]): Float64Array => sampleLoftCharts(sketch, Float64Array.from(charts, (v, k) =>
      k % 2 ? Math.min(1, v) : Math.min(sketch.rows.length, Math.max(tips ? -1 : 0, v))));
    const [places, corners]: [Float64Array, Float64Array] = [sample(mixed), sample(triangles.flat(2))];
    let miss: number = 0;
    triangles.forEach((_, t) => SHARES.forEach((shares, s) => {
      const off: number[] = [0, 1, 2].map((a) =>
        shares.reduce((sum, share, k) => sum + share * corners[3 * (3 * t + k) + a]!, 0) - places[3 * (SHARES.length * t + s) + a]!);
      miss = Math.max(miss, hypot(off[0]!, off[1]!, off[2]!));
    }));
    const [a, b, c, d, e]: number[] = [...bounds.subarray(5 * cell, 5 * cell + 5)];
    return {
      miss,
      bound: (a! / (along * along) + 2 * b! / (along * round) + c! / (round * round)) / 8 + d! / along + e! / round,
    };
  });
}

test("no triangle between samples strays from the loft by more than its cell allows", () => {
  for (const { name, sketch } of listTestLofts(1)) for (const parts of [[1, 1], [3, 1], [1, 3], [2, 2]] as const) {
    const cells = measure(sketch, parts);
    for (const { miss, bound } of cells) assert.ok(miss <= bound + 1e-12, `${name}: ${miss} beyond ${bound}`);
    assert.ok(cells.some(({ miss }) => miss > 1e-3), name);
  }
});

test("the bound of a round tube is hardly more than the arrow of its arcs", () => {
  // In the middle nothing but the arc round the tube bends. The ends fade to a quarter from sketch to sketch.
  const sketch: ILoftSolidSketch = {
    detail: 1, start: [0, -3, 0], end: [0, 39, 0],
    rows: Array.from({ length: 13 }, (_, i) => Array.from({ length: 16 }, (__, j): AutoMovieVector3Tuple =>
      [5 * cos(Math.PI * j / 8), 3 * i, 5 * sin(Math.PI * j / 8)])),
  };
  const arrow: number = 5 * (1 - cos(Math.PI / 16));
  measure(sketch, [1, 1]).slice(6 * 16, 7 * 16).forEach(({ miss, bound }) => {
    assert.ok(Math.abs(miss - arrow) < 0.03 * arrow, `${miss} beside ${arrow}`);
    assert.ok(bound < 1.1 * arrow, `${bound} beside ${arrow}`);
  });
});
