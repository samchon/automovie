import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ICubicBounds } from "./ICubicBounds";
import type { ICubicOperands } from "./ICubicOperands";
import type { IFault } from "./IFault";
import { cubicAllowance } from "./cubicAllowance";
import { cubicExcursions } from "./cubicExcursions";
import { fillCells } from "./fillCells";

/**
 * Find the components outside a cubic's bounds after its original rounding allowance.
 * At a crossing the sign changes only for odd multiplicity. Every component is
 * clipped in local seconds before its extremum is placed on the motion clock.
 *
 * @param start Second at which the cubic starts.
 */
export function cubicFaults(
  coefficients: Float64Array,
  start: number,
  seconds: number,
  { least, most, tolerance, scale, unit }: ICubicBounds,
  whole = AutoMovieGeometryCubicPieceOperations.cubicRange(
    coefficients,
    0,
    0,
    seconds,
  ),
  original?: ICubicOperands,
): IFault[] {
  const free: number = cubicAllowance(coefficients, seconds, tolerance);
  const { cubicRange } = AutoMovieGeometryCubicPieceOperations;
  return cubicExcursions(coefficients, start, seconds, least - free, most + free, whole, original).map(({
    interval, from, to, worst, local, above, value: measured,
  }): IFault => {
    const value: number = measured - (above ? most : least);
    const inside = (second: number): number => Math.min(
      Math.max(second - start, from),
      to,
    );
    return {
      interval, worst,
      ...(local ? { local: {
        ...local,
        ...(local.extreme ? { extreme: [local.extreme[0], local.extreme[2] - (above ? most : least), local.extreme[2]] as const } : {}),
      } } : {}),
      remains: { value, unit },
      weight: Math.abs(value) / scale,
      cells: fillCells(interval, (begin: number, end: number): number => {
        const own = cubicRange(coefficients, 0, inside(begin), inside(end));
        return Math.max(0, above ? own.greatest - most : least - own.least) / scale;
      }),
    };
  });
}
