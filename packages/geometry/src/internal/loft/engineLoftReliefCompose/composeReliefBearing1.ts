import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";

/**
 * Compose the first-order bearing direction frame `(e, e_s, e_t)` and its
 * reusable trigonometric/basis intermediates `(g, hVec, cp, sp)` shared by
 * first- and second-order relief evaluators.
 */
export function composeReliefBearing1(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  c: AutoMovieVector3Tuple,
  phi: readonly number[],
  psi: readonly number[],
): {
  readonly g: AutoMovieVector3Tuple;
  readonly hVec: AutoMovieVector3Tuple;
  readonly cp: number;
  readonly sp: number;
  readonly e: AutoMovieVector3Tuple;
  readonly es: AutoMovieVector3Tuple;
  readonly et: AutoMovieVector3Tuple;
} {
  const cf: number = Math.cos(phi[0]!);
  const sf: number = Math.sin(phi[0]!);
  const cp: number = Math.cos(psi[0]!);
  const sp: number = Math.sin(psi[0]!);
  const g: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
    [cf, a],
    [sf, b],
  ]);
  const hVec: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
    [-sf, a],
    [cf, b],
  ]);
  const e: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
    [cp, g],
    [sp, c],
  ]);
  const es: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
    [-sp * psi[1]!, g],
    [cp * phi[1]!, hVec],
    [cp * psi[1]!, c],
  ]);
  const et: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
    [-sp * psi[2]!, g],
    [cp * phi[2]!, hVec],
    [cp * psi[2]!, c],
  ]);
  return { g, hVec, cp, sp, e, es, et };
}
