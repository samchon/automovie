import type { AutoMovieHumanGrooveFade } from "../../../generation/body/surface/AutoMovieHumanGrooveFade";
import { humanGrooveFadeAdmit } from "./humanGrooveFadeAdmit";

/**
 * Whether a groove stays admitted at every width share down to nothing.
 *
 * @param groove The groove at its full form.
 */
export function humanGrooveFadeHolds(
  groove: AutoMovieHumanGrooveFade.IGroove,
): boolean {
  humanGrooveFadeAdmit(groove);
  return groove.depth <= groove.half * groove.turn;
}
