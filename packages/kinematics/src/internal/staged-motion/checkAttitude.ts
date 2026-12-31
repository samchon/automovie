import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { boundAttitude } from "./boundAttitude";
import { leavesSphere } from "./leavesSphere";

/**
 * The first knot or interior at which the curve cannot be used. An open
 * bound has no measured length. Leave its polynomial for the writer to report.
 */
export function checkAttitude(
  curve: IAutoMovieStagedCurve,
): { readonly piece: number; readonly found: number | null } | null {
  const { times, coefficients } = curve;
  const pieces = times.length - 1;
  const lengths = new Float64Array(2 * pieces);
  for (let i = 0; i < pieces; ++i) {
    lengths[2 * i] = lengthAt(coefficients, 16 * i, 0);
    lengths[2 * i +
      1] =
      lengthAt(coefficients, 16 * i, times[i + 1]! - times[i]!);
  }
  const near = (length: number): boolean => Math.abs(length - 1) <=
    checkAttitude.UNIT;
  const isUnit = (knot: number): boolean =>
    (knot === 0 || near(lengths[2 * knot - 1]!)) &&
    (knot === pieces || near(lengths[2 * knot]!));
  // Both sides of every inserted knot share the same two unit endpoints.
  // Find those endpoints and check the continuation once for the whole run.
  let after = 0;
  let origin = 0;
  let through = 0;
  const part = new Float64Array(4);
  let allowance: number | null = 0;
  const whole = (length: number, knot: number): boolean => {
    if (near(length)) return true;
    if (knot >= after) {
      const before = knot - 1;
      after = knot + 1;
      while (after <= pieces && !isUnit(after)) ++after;
      if (before < 0 || after > pieces) allowance = 0;
      else {
        // An impact can itself have unit length. Restart later cuts
        // from the original coefficients, never from a rounded restart.
        while (through < before) {
          ++through;
          if (!leavesSphere.continues(times, coefficients, origin, through, part))
            origin = through;
        }
        allowance = leavesSphere(curve, before, after, origin, part);
        // A newly authored piece at a unit knot may agree exactly with
        // its predecessor yet be the source of the following cuts.
        if (allowance !== null && origin < before) {
          origin = before;
          allowance = leavesSphere(curve, before, after, origin, part);
        }
        through = after - 1;
        if (allowance !== null) {
          origin = after;
          through = after;
        }
      }
    }
    return allowance === null || Math.abs(length - 1) <= checkAttitude.UNIT + allowance;
  };
  for (let piece = 0; piece < pieces; ++piece) {
    const begin = lengths[2 * piece]!;
    const end = lengths[2 * piece + 1]!;
    if (!whole(begin, piece)) return { piece, found: begin };
    if (!whole(end, piece + 1)) return { piece, found: end };
    const span = times[piece + 1]! - times[piece]!;
    const bound = boundAttitude(
      coefficients,
      16 * piece,
      span,
      checkAttitude.MIDDLE,
    );
    if (bound !== "safe")
      return { piece, found: bound === "undecided" ? null : lengthAt(coefficients, 16 * piece, span * bound) };
  }
  return null;
}

export namespace checkAttitude {
  /** Length tolerance of a rigid transform's rotation. */
  export const UNIT: number = 1e-6;

  /** Normalization may amplify the rounding error at most twice. */
  export const MIDDLE: number = 0.5;
}

function lengthAt(
  coefficients: Float64Array,
  base: number,
  second: number,
): number {
  let squared = 0;
  for (let at = base; at < base + 16; at += 4) {
    const value = AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, at, second);
    squared += value * value;
  }
  return Math.sqrt(squared);
}
