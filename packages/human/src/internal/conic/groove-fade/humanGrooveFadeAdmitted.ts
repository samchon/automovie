import type { AutoMovieHumanGrooveFade } from "../../../generation/body/surface/AutoMovieHumanGrooveFade";
import { humanGrooveFadeAdmit } from "./humanGrooveFadeAdmit";

/**
 * Whether a groove's two flank arcs are conics: its tangent lines meet between its anchors.
 *
 * @param groove The groove.
 */
export function humanGrooveFadeAdmitted(
  groove: AutoMovieHumanGrooveFade.IGroove,
): boolean {
  humanGrooveFadeAdmit(groove);
  return groove.depth < groove.half * Math.tan(groove.turn);
}
