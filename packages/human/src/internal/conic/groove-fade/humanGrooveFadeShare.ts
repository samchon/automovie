import { AutoMovieEngineMath } from "@automovie/engine";

/**
 * The width share along a run: whole up to `from`, down to `least` at `to` by the quintic smoothstep, `least` past it.
 *
 * @param station The station, mm.
 * @param from Where the groove starts to narrow, mm.
 * @param to Where it has narrowed to its remainder, mm, past `from`.
 * @param least The remainder's width share, in (0, 1].
 *
 * @evidence contracts/development/implementation.md#principled-implementation The quintic smoothstep's first two derivatives vanish at both ends, so the groove's fields keep the wall's promised continuity where the narrowing starts and stops.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One clamp of the argument, one polynomial.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts An empty interval and a remainder outside (0, 1] are refused; the remainder is stated, not hidden.
 * @evidence contracts/development/common.md#meaningful-documentation States the units and what is held outside the interval.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure map coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Owns nothing.
 */
export function humanGrooveFadeShare(station: number, from: number, to: number, least: number): number {
  if (to <= from) throw new Error("groove fade: the narrowing needs a stretch to run over");
  if (least <= 0 || least > 1) throw new Error("groove fade: the remainder's width share lies in (0, 1]");
  const t: number = Math.min(1, Math.max(0, (station - from) / (to - from)));
  return 1 - (1 - least) * (10 * AutoMovieEngineMath.pow(t, 3) - 15 * AutoMovieEngineMath.pow(t, 4) + 6 * AutoMovieEngineMath.pow(t, 5));
}
