/**
 * Result of projecting a load line onto the bounded support region in one sparse QP.
 *
 * - `certified`: `0` when inside, `-distance` when clearly outside and clear of artificial bounds.
 * - `empty`: the whole bounded support region is certified infeasible (`reserve = -Infinity`).
 * - `fallback`: undecided, stalled, near an artificial `OPEN` box, or in the boundary tolerance band.
 */
export type IBoundedProjection =
  | { readonly type: "certified"; readonly reserve: number }
  | { readonly type: "empty" }
  | { readonly type: "fallback" };
