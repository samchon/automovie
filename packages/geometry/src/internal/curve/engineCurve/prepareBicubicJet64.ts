import type {
  AutoMovieBernsteinGrid64,
  AutoMovieBernsteinPolynomial64,
} from "@automovie/interface";

import { differentiateBernsteinGrid } from "../../bernstein-polynomials/differentiateBernsteinGrid";
import { evaluateBernsteinGrid } from "../../bernstein-polynomials/evaluateBernsteinGrid";
import { cubic } from "../engineCurveMath64/cubic";
import { derivative } from "../engineCurveMath64/derivative";
import type { IBicubicJet64 } from "./IBicubicJet64";

/**
 * Prepare a reader of one bicubic patch's point and partials.
 *
 * The first sample at a `v` reduces the grid to two cubics over `u`, one of the
 * points and one of their rate. Later samples at that `v` read only these. Adds
 * no admission, so a partial that overflows is returned as it is.
 *
 * @param grid Four rows of four controls, which must not change while read.
 * @param uWidth Chart width along a row, not zero.
 * @param vWidth Chart width across the rows, not zero.
 * @returns A reader by the shares of both widths, from zero to one.
 */
export function prepareBicubicJet64(
  grid: AutoMovieBernsteinGrid64,
  uWidth: number,
  vWidth: number,
): (u: number, v: number) => IBicubicJet64 {
  const rates: AutoMovieBernsteinGrid64 = differentiateBernsteinGrid(
    grid,
    1 / vWidth,
  );
  const rows: Map<
    number,
    readonly [
      points: AutoMovieBernsteinPolynomial64,
      rates: AutoMovieBernsteinPolynomial64,
    ]
  > = new Map();
  return (u: number, v: number): IBicubicJet64 => {
    let row: ReturnType<(typeof rows)["get"]> = rows.get(v);
    if (row === undefined) {
      row = [evaluateBernsteinGrid(grid, v), evaluateBernsteinGrid(rates, v)];
      rows.set(v, row);
    }
    return {
      position: cubic(row[0], u),
      uPartial: derivative(row[0], u, uWidth),
      vPartial: cubic(row[1], u),
    };
  };
}
