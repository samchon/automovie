import { AutoMovieArchetypeMass } from "../../../core/AutoMovieArchetypeMass";

/**
 * Keep each tensor contribution until its one complete reduction can decide
 * representability.
 */
export function contributions(): Record<
  keyof AutoMovieArchetypeMass.IInertia,
  number[]
> {
  return { xx: [], yy: [], zz: [], xy: [], xz: [], yz: [] };
}
