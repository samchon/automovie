import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";

/**
 * Read the square chart direction at unit world speed from jet `j`.
 *
 * Built by the inverse metric from the chart tangent (u',v'), signed along
 * `toward` for side=1 and against it for -1. Null for a failed metric
 * solve, vanishing speed or zero sidedness.
 */
export function solidRailSquare(
  j: ISolidSurfaceJet1,
  tangent: readonly [number, number],
  toward: Readonly<AutoMovieVector3Tuple>,
  side: number,
  note?: Record<string, number>,
  key: string = "",
): [number, number] | null {
  const E: number = AutoMovieGeometrySolidVector.dot(j.u, j.u);
  const F: number = AutoMovieGeometrySolidVector.dot(j.u, j.v);
  const G: number = AutoMovieGeometrySolidVector.dot(j.v, j.v);
  const e: [number, number] | null = AutoMovieGeometrySolidVector.solve2(
    E,
    F,
    F,
    G,
    [-tangent[1], tangent[0]],
  );
  if (e === null) return null;
  // Rounding can leave a degenerate metric's quadratic form below zero.
  const squared: number =
    E * e[0] * e[0] + 2 * F * e[0] * e[1] + G * e[1] * e[1];
  if (squared <= 0) return null;
  const speed: number = Math.sqrt(squared);
  const out: number = AutoMovieGeometrySolidVector.dot(
    AutoMovieGeometrySolidVector.combine([
      [e[0], j.u],
      [e[1], j.v],
    ]),
    toward,
  );
  if (note !== undefined) {
    note[key + "Out"] = out / speed;
    note[key + "Speed"] = speed;
  }
  if (Math.abs(out) <= 0) return null;
  const turn: number = ((out > 0 ? 1 : -1) * side) / speed;
  return [e[0] * turn, e[1] * turn];
}
