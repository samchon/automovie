import {
  type AutoMovieBernsteinGrid64,
  type IAutoMovieLocalHermiteField64,
  type IAutoMovieLocalHermiteStream64,
  type IAutoMoviePlanLocalHermite64,
  type IAutoMoviePlanLocalHermite64Leaf,
  type IAutoMoviePlanLocalHermite64Plan,
} from "@automovie/interface";

import { AutoMovieGeometryLocalHermiteField64 } from "../../../geometry/curve/AutoMovieGeometryLocalHermiteField64";
import { boundBicubicSecondDerivatives64 } from "../boundBicubicSecondDerivatives64";
import { splitBicubicGridHalf64 } from "./splitBicubicGridHalf64";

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
  const field: IAutoMovieLocalHermiteField64.IPrepared =
    AutoMovieGeometryLocalHermiteField64.prepare(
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
      if (cells.length > input.maxCellsPerInterval)
        return { cells: [], leaves: [], reason: "resource-unprocessed: maxCellsPerInterval" };
      const stack: IAutoMoviePlanLocalHermite64Leaf[] = new Array(cells.length);
      for (let k: number = 0; k < cells.length; ++k) {
        const cell: IAutoMovieLocalHermiteField64.ICell = cells[k]!;
        stack[cells.length - 1 - k] = {
          u0: cell.u0,
          u1: cell.u1,
          grid: cell.grid,
          t0: 0,
          t1: 1,
          error: 0,
          patch: `${input.name}.interval.${interval}.cell.${k}`,
        };
      }
      while (stack.length) {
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
        // Each split replaces one pending leaf by two. Neither child can
        // reduce the final count, even if it qualifies immediately.
        if (stack.length + leaves.length + 2 > input.maxCellsPerInterval)
          return {
            cells: [],
            leaves: [],
            reason: "resource-unprocessed: maxCellsPerInterval",
          };
        const [a, z]: [AutoMovieBernsteinGrid64, AutoMovieBernsteinGrid64] =
          splitBicubicGridHalf64(cell.grid, alongU);
        if (alongU) {
          stack.push(
            {
              u0: middle,
              u1: cell.u1,
              t0: cell.t0,
              t1: cell.t1,
              grid: z,
              error: 0,
              patch: cell.patch,
            },
            {
              u0: cell.u0,
              u1: middle,
              t0: cell.t0,
              t1: cell.t1,
              grid: a,
              error: 0,
              patch: cell.patch,
            },
          );
        } else {
          stack.push(
            {
              u0: cell.u0,
              u1: cell.u1,
              t0: middle,
              t1: cell.t1,
              grid: z,
              error: 0,
              patch: cell.patch,
            },
            {
              u0: cell.u0,
              u1: cell.u1,
              t0: cell.t0,
              t1: middle,
              grid: a,
              error: 0,
              patch: cell.patch,
            },
          );
        }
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
