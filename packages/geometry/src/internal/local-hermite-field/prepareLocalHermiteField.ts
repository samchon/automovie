import type {
  AutoMovieBernsteinGrid64,
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieLocalHermiteField64,
} from "@automovie/interface";

import { evaluateBernsteinVector } from "../bernstein-polynomials/evaluateBernsteinVector";
import { prepareBernsteinHermiteGrid } from "../bernstein-polynomials/prepareBernsteinHermiteGrid";
import { restrictBernsteinVector } from "../bernstein-polynomials/restrictBernsteinVector";
import { pchipSecant } from "../curve-interpolation/pchipSecant";
import { readPchipWidths } from "../curve-interpolation/readPchipWidths";
import { clone } from "../curve/engineCurveMath64/clone";
import { derivative } from "../curve/engineCurveMath64/derivative";
import { mix } from "../curve/engineCurveMath64/mix";
import { overflowsCurveVectors } from "../curve/overflowsCurveVectors";
import { locateSpan } from "../sorted-search/locateSpan";
import type { ILocalHermiteStencilItem } from "./ILocalHermiteStencilItem";
import { prepareLocalHermiteStencil } from "./prepareLocalHermiteStencil";
import { readLocalHermitePathKnots } from "./readLocalHermitePathKnots";

/**
 * Admit increasing physical stations with corresponding continuous open cubic
 * paths, then read each station interval's Hermite cells or a station jet.
 * Station spacing, derivatives and cell controls outside binary64 throw.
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
  const h: number[] = readPchipWidths(stations);
  const stencils: ILocalHermiteStencilItem[][] = [];
  if (interpolation === "quadratic")
    for (let j: number = 0; j < count; ++j)
      stencils.push(prepareLocalHermiteStencil(h, count, j));
  // Each caller-owned field retains only what its reads have formed. Cells and
  // their mutable grids belong to the individual interval result.
  const partitions: number[][] = new Array(count - 1);
  // The cuts of each path and the secants of each interval, by first phase. Up
  // to four intervals read the same ones, and no returned cell refers to them.
  type Retained = Map<
    number,
    readonly [end: number, controls: AutoMovieBernsteinPolynomial64]
  >;
  const cuts: Retained[] = paths.map((): Retained => new Map());
  const rises: Retained[] = h.map((): Retained => new Map());

  /** Read the controls from phase `a` to `b`, forming them on first use. */
  function retain(
    retained: Retained,
    a: number,
    b: number,
    form: () => AutoMovieBernsteinPolynomial64,
  ): AutoMovieBernsteinPolynomial64 {
    const known: ReturnType<Retained["get"]> = retained.get(a);
    if (known !== undefined && known[0] === b) return known[1];
    const formed: AutoMovieBernsteinPolynomial64 = form();
    retained.set(a, [b, formed]);
    return formed;
  }

  /** Read the secant controls over one station interval. */
  function secant(
    interval: number,
    left: AutoMovieBernsteinPolynomial64,
    right: AutoMovieBernsteinPolynomial64,
  ): AutoMovieBernsteinPolynomial64 {
    const width: number = h[interval]!;
    return left.map(
      (l: AutoMovieVector3Tuple, k: number): AutoMovieVector3Tuple => {
        const r: AutoMovieVector3Tuple = right[k]!;
        return [
          pchipSecant(l[0], r[0], width),
          pchipSecant(l[1], r[1], width),
          pchipSecant(l[2], r[2], width),
        ];
      },
    );
  }

  /** Weight a cell's secants, whose first one covers interval `from`. */
  function combine(
    j: number,
    secants: readonly AutoMovieBernsteinPolynomial64[],
    from: number,
  ): AutoMovieBernsteinPolynomial64 {
    const out: AutoMovieBernsteinPolynomial64 = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ];
    // Secants precede the weights so a common spatial translation cancels first.
    for (const { interval, factor } of stencils[j]!) {
      const slopes: AutoMovieBernsteinPolynomial64 = secants[interval - from]!;
      for (let k: number = 0; k < 4; k++) {
        const sk = slopes[k]!;
        const ok = out[k]!;
        ok[0] += factor * sk[0];
        ok[1] += factor * sk[1];
        ok[2] += factor * sk[2];
      }
    }
    return out;
  }

  /** Build one cell of the quadratic law from its restricted support paths. */
  function blend(
    index: number,
    values: readonly AutoMovieBernsteinPolynomial64[],
    from: number,
    a: number,
    b: number,
  ): AutoMovieBernsteinGrid64 {
    // Both stations of the interval weight the same secants.
    const secants: AutoMovieBernsteinPolynomial64[] = values.slice(1).map(
      (
        right: AutoMovieBernsteinPolynomial64,
        i: number,
      ): AutoMovieBernsteinPolynomial64 =>
        retain(rises[from + i]!, a, b, (): AutoMovieBernsteinPolynomial64 =>
          secant(from + i, values[i]!, right),
        ),
    );
    const start: AutoMovieBernsteinPolynomial64 = combine(index, secants, from);
    const end: AutoMovieBernsteinPolynomial64 = combine(index + 1, secants, from);
    const grid: AutoMovieBernsteinGrid64 = prepareBernsteinHermiteGrid(
      values[index - from]!,
      values[index + 1 - from]!,
      start,
      end,
      h[index]!,
    );
    // An end rule or a handle offset can overflow over representable secants.
    if ([start, end, grid[1]!, grid[2]!].some(overflowsCurveVectors))
      throw new Error("Station interval controls must be representable");
    return grid;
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
      for (let k: number = 0; k < cellCount; ++k) {
        const a: number = partition[k]!;
        const b: number = partition[k + 1]!;
        // Restricted support paths in station order, from the first one.
        const values: AutoMovieBernsteinPolynomial64[] = [];
        for (let j: number = firstPath; j <= lastPath; ++j) {
          const si: number = j - firstPath;
          const pathKnots: number[] = knots[j]!;
          const lastSpan: number = pathKnots.length - 2;
          let piece: number = cursors[si]!;
          while (piece < lastSpan && a >= pathKnots[piece + 1]!) ++piece;
          cursors[si] = piece;
          const start: number = pathKnots[piece]!;
          const width: number = pathKnots[piece + 1]! - start;
          values.push(
            retain(cuts[j]!, a, b, (): AutoMovieBernsteinPolynomial64 =>
              restrictBernsteinVector(
                ownedSpans[j]![piece]!,
                (a - start) / width,
                (b - start) / width,
              ),
            ),
          );
        }
        const first: AutoMovieBernsteinPolynomial64 = values[index - firstPath]!,
          last: AutoMovieBernsteinPolynomial64 = values[index + 1 - firstPath]!;
        const grid: AutoMovieBernsteinGrid64 =
          interpolation === "ruled"
            ? [
                first.map(clone),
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
                last.map(clone),
              ]
            : blend(index, values, firstPath, a, b);
        cells[k] = { u0: a, u1: b, grid };
      }
      return cells;
    },
    station: (
      index: number,
      u: number,
    ): IAutoMovieLocalHermiteField64.IJet => {
      if (!Number.isInteger(index) || index < 0 || index >= count || u < 0 || u > 1)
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
      const pathPartial: AutoMovieVector3Tuple = derivative(ownSpan, localU, width);
      if (overflowsCurveVectors([pathPartial]))
        throw new Error("Station path partial must be representable");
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
        stationPartial[0] = pchipSecant(first[0], last[0], hi);
        stationPartial[1] = pchipSecant(first[1], last[1], hi);
        stationPartial[2] = pchipSecant(first[2], last[2], hi);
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
        stationPartial[0] += factor * pchipSecant(a[0], b[0], hi);
        stationPartial[1] += factor * pchipSecant(a[1], b[1], hi);
        stationPartial[2] += factor * pchipSecant(a[2], b[2], hi);
      }
      // The one-sided end rule can exceed representable secants.
      if (overflowsCurveVectors([stationPartial]))
        throw new Error("Station derivative must be representable");
      return { position, pathPartial, stationPartial };
    },
  };
}
