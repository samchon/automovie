import {
  type AutoMovieBernsteinGrid64,
  type AutoMovieBernsteinPolynomial64,
  type AutoMovieVector3Tuple,
  type IAutoMovieLocalHermiteField64,
  type IAutoMovieLocalHermiteStream64,
  type IAutoMoviePlanLocalHermite64,
  type IAutoMoviePlanLocalHermite64Leaf,
  type IAutoMoviePlanLocalHermite64Plan,
} from "@automovie/interface";

import { AutoMovieGeometryBernsteinSubdivision64 } from "../../../geometry/curve/AutoMovieGeometryBernsteinSubdivision64";
import { AutoMovieGeometryLocalHermiteField64 } from "../../../geometry/curve/AutoMovieGeometryLocalHermiteField64";
import { boundBicubicSecondDerivatives64 } from "../boundBicubicSecondDerivatives64";

/**
 * Prepare a physical-station Hermite field and its interval planner.
 *
 * The field borrows the given millimetre paths; keep them unchanged.
 */
export function planLocalHermite64(
  input: IAutoMovieLocalHermiteStream64.IInput,
): IAutoMoviePlanLocalHermite64.IResult {
  const vertexOffset: number = input.vertexOffset ?? 0;
  if (
    !input.name.trim() ||
    !input.topologyDomain.trim() ||
    !Number.isFinite(input.toleranceMm) ||
    input.toleranceMm <= 0 ||
    !Number.isSafeInteger(input.maxCellsPerInterval) ||
    input.maxCellsPerInterval < 1 ||
    !Number.isSafeInteger(input.maxVerticesPerChunk) ||
    input.maxVerticesPerChunk < 3 ||
    !Number.isSafeInteger(vertexOffset) ||
    vertexOffset < 0
  )
    throw new Error(
      "Named physical domain, positive tolerance and resource budgets required",
    );
  const field: IAutoMovieLocalHermiteField64.IPrepared = AutoMovieGeometryLocalHermiteField64.prepare(
    input.stations,
    input.paths,
    input.stationInterpolation ?? "quadratic",
  );
  function plan(interval: number): IAutoMoviePlanLocalHermite64Plan {
    if (interval >= input.paths.length - 1) return { cells: [], leaves: [] };
    try {
      const cells: IAutoMovieLocalHermiteField64.ICell[] =
          field.interval(interval),
        leaves: IAutoMoviePlanLocalHermite64Leaf[] = [];
      const stack: IAutoMoviePlanLocalHermite64Leaf[] = cells
        .map(
          (
            cell: IAutoMovieLocalHermiteField64.ICell,
            k: number,
          ): IAutoMoviePlanLocalHermite64Leaf => ({
            ...cell,
            t0: 0,
            t1: 1,
            error: 0,
            patch: `${input.name}.interval.${interval}.cell.${k}`,
          }),
        )
        .reverse();
      while (stack.length) {
        if (stack.length + leaves.length > input.maxCellsPerInterval)
          return {
            cells: [],
            leaves: [],
            reason: "resource-unprocessed: maxCellsPerInterval",
          };
        const cell: IAutoMoviePlanLocalHermite64Leaf = stack.pop()!,
          b: [number, number, number] = boundBicubicSecondDerivatives64(
            cell.grid,
          );
        cell.error = b[0] + b[1] + b[2];
        if (cell.error <= input.toleranceMm) {
          leaves.push(cell);
          continue;
        }
        const alongU: boolean = b[0] >= b[2];
        const middle: number = alongU
          ? (cell.u0 + cell.u1) / 2
          : (cell.t0 + cell.t1) / 2;
        if (
          alongU
            ? middle <= cell.u0 || middle >= cell.u1
            : middle <= cell.t0 || middle >= cell.t1
        )
          throw new Error(
            "collapsed-subdivision: unresolvable subdivision chart",
          );
        const a: AutoMovieBernsteinGrid64 = [],
          z: AutoMovieBernsteinGrid64 = [];
        if (alongU)
          for (const row of cell.grid) {
            const pieces: [
              AutoMovieBernsteinPolynomial64,
              AutoMovieBernsteinPolynomial64,
            ] = AutoMovieGeometryBernsteinSubdivision64.split(row, 0.5);
            a.push(pieces[0]);
            z.push(pieces[1]);
          }
        else {
          const columns: [
            AutoMovieBernsteinPolynomial64,
            AutoMovieBernsteinPolynomial64,
          ][] = [0, 1, 2, 3].map(
            (
              c: number,
            ): [
              AutoMovieBernsteinPolynomial64,
              AutoMovieBernsteinPolynomial64,
            ] =>
              AutoMovieGeometryBernsteinSubdivision64.split(
                cell.grid.map(
                  (
                    row: AutoMovieBernsteinPolynomial64,
                  ): AutoMovieVector3Tuple => row[c]!,
                ),
                0.5,
              ),
          );
          for (let r: number = 0; r < 4; r++) {
            a.push(
              columns.map(
                (
                  p: [
                    AutoMovieBernsteinPolynomial64,
                    AutoMovieBernsteinPolynomial64,
                  ],
                ): AutoMovieVector3Tuple => p[0][r]!,
              ),
            );
            z.push(
              columns.map(
                (
                  p: [
                    AutoMovieBernsteinPolynomial64,
                    AutoMovieBernsteinPolynomial64,
                  ],
                ): AutoMovieVector3Tuple => p[1][r]!,
              ),
            );
          }
        }
        stack.push(
          { ...cell, grid: z, ...(alongU ? { u0: middle } : { t0: middle }) },
          { ...cell, grid: a, ...(alongU ? { u1: middle } : { t1: middle }) },
        );
      }
      return { cells, leaves };
    } catch (error) {
      return {
        cells: [],
        leaves: [],
        reason: `arithmetic-unprocessed: ${error instanceof Error ? error.message : "unresolved interval"}`,
      };
    }
  }
  return { field, plan };
}
