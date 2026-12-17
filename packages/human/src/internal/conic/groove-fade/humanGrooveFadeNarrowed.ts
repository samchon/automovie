import type { AutoMovieHumanGrooveFade } from "../../../generation/body/surface/AutoMovieHumanGrooveFade";
import { humanGrooveFadeAdmit } from "./humanGrooveFadeAdmit";

/**
 * The groove at a width share: its half width by `q`, its depth by `q^2`, its turn by `q`.
 *
 * @param groove The groove at its full form.
 * @param q The width share, in (0, 1].
 */
export function humanGrooveFadeNarrowed(
  groove: AutoMovieHumanGrooveFade.IGroove,
  q: number,
): AutoMovieHumanGrooveFade.IGroove {
  humanGrooveFadeAdmit(groove);
  if (q <= 0 || q > 1)
    throw new Error("groove fade: a width share lies in (0, 1]");
  return {
    half: groove.half * q,
    depth: groove.depth * q * q,
    turn: groove.turn * q,
  };
}
