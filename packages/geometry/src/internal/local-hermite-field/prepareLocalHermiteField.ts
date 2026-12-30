import type {
  AutoMovieBernsteinGrid64,
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieLocalHermiteField64,
} from "@automovie/interface";

import { differentiateBernsteinVector } from "../bernstein-polynomials/differentiateBernsteinVector";
import { evaluateBernsteinVector } from "../bernstein-polynomials/evaluateBernsteinVector";
import { prepareBernsteinHermiteGrid } from "../bernstein-polynomials/prepareBernsteinHermiteGrid";
import { restrictBernsteinVector } from "../bernstein-polynomials/restrictBernsteinVector";
import { mix } from "../curve/engineCurveMath64/mix";
import { locateSpan } from "../sorted-search/locateSpan";
import type { ILocalHermiteStencilItem } from "./ILocalHermiteStencilItem";
import { prepareLocalHermiteStencil } from "./prepareLocalHermiteStencil";
import { readLocalHermitePathKnots } from "./readLocalHermitePathKnots";

/**
 * Admit increasing physical stations with corresponding continuous open cubic
 * paths, then read each station interval's Hermite cells or a station jet.
 */
export function prepareLocalHermiteField(
  stations: readonly number[],
  paths: readonly IAutoMovieCubicBezierCurve64[],
  interpolation: "quadratic" | "ruled" = "quadratic",
): IAutoMovieLocalHermiteField64.IPrepared {
  if (interpolation !== "quadratic" && interpolation !== "ruled")
    throw new Error(
      "An explicit supported station interpolation is required",
    );
  const count: number = paths.length;
  if (
    count < 2 ||
    stations.length !== count ||
    stations.some(
      (s: number, i: number): boolean =>
        i > 0 && s <= stations[i - 1]!,
    )
  )
    throw new Error(
      "Increasing physical stations and corresponding paths required",
    );
  const knots: number[][] = paths.map(readLocalHermitePathKnots);
  // Copy every admitted span once at preparation so repeated station() and
  // interval() reads never re-read or re-clone caller spans.
  const ownedSpans: AutoMovieBernsteinPolynomial64[][] = paths.map(
    (path: IAutoMovieCubicBezierCurve64): AutoMovieBernsteinPolynomial64[] =>
      path.spans.map(
        (span): AutoMovieBernsteinPolynomial64 => [
          [span[0][0], span[0][1], span[0][2]],
          [span[1][0], span[1][1], span[1][2]],
          [span[2][0], span[2][1], span[2][2]],
          [span[3][0], span[3][1], span[3][2]],
        ],
      ),
  );
  const h: number[] = new Array<number>(count - 1);
  for (let i: number = 0; i + 1 < count; ++i)
    h[i] = stations[i + 1]! - stations[i]!;
  const stencils: ILocalHermiteStencilItem[][] = [];
  if (interpolation === "quadratic")
    for (let j: number = 0; j < count; ++j)
      stencils.push(prepareLocalHermiteStencil(h, count, j));
  // Each caller-owned field retains only the partitions it actually reads.
  // Cells and their mutable grids belong to the individual interval result.
  const partitions: number[][] = new Array(count - 1);

  function combine(
    j: number,
    values: Map<number, AutoMovieBernsteinPolynomial64>,
  ): AutoMovieBernsteinPolynomial64 {
    const out: AutoMovieBernsteinPolynomial64 = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ];
    // Form secants before weighting so a common spatial translation cancels first.
    const stencil: readonly ILocalHermiteStencilItem[] = stencils[j]!;
    for (let s: number = 0; s < stencil.length; ++s) {
      const { interval, factor } = stencil[s]!;
      const left = values.get(interval)!;
      const right = values.get(interval + 1)!;
      const invH: number = 1 / h[interval]!;
      for (let k: number = 0; k < 4; k++) {
        const lk = left[k]!;
        const rk = right[k]!;
        const ok = out[k]!;
        ok[0] += factor * ((rk[0] - lk[0]) * invH);
        ok[1] += factor * ((rk[1] - lk[1]) * invH);
        ok[2] += factor * ((rk[2] - lk[2]) * invH);
      }
    }
    return out;
  }

  return {
    interval: (index: number): IAutoMovieLocalHermiteField64.ICell[] => {
      if (!Number.isInteger(index) || index < 0 || index >= count - 1)
        throw new Error("Station interval index outside field");
      // A quadratic endpoint stencil adds at most one neighbouring path on
      // either side of the incident pair. The end stencils point inward.
      const firstPath: number =
        interpolation === "ruled" ? index : Math.max(0, index - 1);
      const lastPath: number =
        interpolation === "ruled" ? index + 1 : Math.min(count - 1, index + 2);
      let partition: number[] | undefined = partitions[index];
      if (partition === undefined) {
        const phases: Set<number> = new Set();
        for (let j: number = firstPath; j <= lastPath; ++j)
          for (const phase of knots[j]!) phases.add(phase);
        partition = [...phases].sort((a: number, b: number): number => a - b);
        partitions[index] = partition;
      }
      // Advance each support path's span cursor monotonically across the partition.
      const cursors: Int32Array = new Int32Array(lastPath - firstPath + 1);
      const cellCount: number = partition.length - 1;
      const cells: IAutoMovieLocalHermiteField64.ICell[] = new Array(cellCount);
      const values: Map<number, AutoMovieBernsteinPolynomial64> = new Map();
      for (let k: number = 0; k < cellCount; ++k) {
        const a: number = partition[k]!;
        const b: number = partition[k + 1]!;
        values.clear();
        for (let j: number = firstPath; j <= lastPath; ++j) {
          const si: number = j - firstPath;
          const pathKnots: number[] = knots[j]!;
          const lastSpan: number = pathKnots.length - 2;
          let piece: number = cursors[si]!;
          while (piece < lastSpan && a >= pathKnots[piece + 1]!) ++piece;
          cursors[si] = piece;
          const start: number = pathKnots[piece]!;
          const width: number = pathKnots[piece + 1]! - start;
          values.set(
            j,
            restrictBernsteinVector(
              ownedSpans[j]![piece]!,
              (a - start) / width,
              (b - start) / width,
            ),
          );
        }
        const first: AutoMovieBernsteinPolynomial64 = values.get(index)!,
          last: AutoMovieBernsteinPolynomial64 = values.get(index + 1)!;
        const grid: AutoMovieBernsteinGrid64 =
          interpolation === "ruled"
            ? [
                first,
                first.map(
                  (
                    p: AutoMovieVector3Tuple,
                    c: number,
                  ): AutoMovieVector3Tuple => mix(p, last[c]!, 1 / 3),
                ),
                first.map(
                  (
                    p: AutoMovieVector3Tuple,
                    c: number,
                  ): AutoMovieVector3Tuple => mix(p, last[c]!, 2 / 3),
                ),
                last,
              ]
            : prepareBernsteinHermiteGrid(
                first,
                last,
                combine(index, values),
                combine(index + 1, values),
                h[index]!,
              );
        cells[k] = { u0: a, u1: b, grid };
      }
      return cells;
    },
    station: (
      index: number,
      u: number,
    ): IAutoMovieLocalHermiteField64.IJet => {
      if (index < 0 || index >= count || u < 0 || u > 1)
        throw new Error("Station jet outside admitted chart");
      const k: number = locateSpan(knots[index]!, u);
      const start: number = knots[index]![k]!;
      const width: number = knots[index]![k + 1]! - start;
      const localU: number = (u - start) / width;
      const ownSpan: AutoMovieBernsteinPolynomial64 = ownedSpans[index]![k]!;
      const position: AutoMovieVector3Tuple = evaluateBernsteinVector(
        ownSpan,
        localU,
      );
      const pathPartial: AutoMovieVector3Tuple = evaluateBernsteinVector(
        differentiateBernsteinVector(ownSpan, 1 / width),
        localU,
      );
      function point(j: number): AutoMovieVector3Tuple {
        if (j === index) return position;
        const pathKnots: number[] = knots[j]!;
        const spanIndex: number = locateSpan(pathKnots, u);
        const spanStart: number = pathKnots[spanIndex]!;
        const spanWidth: number = pathKnots[spanIndex + 1]! - spanStart;
        return evaluateBernsteinVector(
          ownedSpans[j]![spanIndex]!,
          (u - spanStart) / spanWidth,
        );
      }
      const stationPartial: AutoMovieVector3Tuple = [0, 0, 0];
      if (interpolation === "ruled") {
        const incident: number = Math.min(index, count - 2);
        const first: AutoMovieVector3Tuple = point(incident);
        const last: AutoMovieVector3Tuple = point(incident + 1);
        const hi: number = h[incident]!;
        stationPartial[0] = (last[0] - first[0]) / hi;
        stationPartial[1] = (last[1] - first[1]) / hi;
        stationPartial[2] = (last[2] - first[2]) / hi;
        return { position, pathPartial, stationPartial };
      }
      const evaluated: Map<number, AutoMovieVector3Tuple> = new Map([
        [index, position],
      ]);
      for (const { interval, factor } of stencils[index]!) {
        let a: AutoMovieVector3Tuple | undefined = evaluated.get(interval);
        if (a === undefined) {
          a = point(interval);
          evaluated.set(interval, a);
        }
        let b: AutoMovieVector3Tuple | undefined = evaluated.get(interval + 1);
        if (b === undefined) {
          b = point(interval + 1);
          evaluated.set(interval + 1, b);
        }
        const hi: number = h[interval]!;
        stationPartial[0] += factor * ((b[0] - a[0]) / hi);
        stationPartial[1] += factor * ((b[1] - a[1]) / hi);
        stationPartial[2] += factor * ((b[2] - a[2]) / hi);
      }
      return { position, pathPartial, stationPartial };
    },
  };
}
