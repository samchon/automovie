import type { AutoMovieHumanF1NativeSites } from "../../native-body/f1/AutoMovieHumanF1NativeSites";
import "../../native-body/f1/AutoMovieHumanF1Placing";
import { HUMAN_F1_NATIVE_SITES_REFERENCE } from "./HUMAN_F1_NATIVE_SITES_REFERENCE";
import { humanF1NativeSitesCarry } from "./humanF1NativeSitesCarry";

/**
 * A person's sites: the reference's carried by the person's runs.
 */
export function humanF1NativeSitesResolve(
  person: AutoMovieHumanF1NativeSites.IInput,
): AutoMovieHumanF1NativeSites.ISites {
  return humanF1NativeSitesCarry(HUMAN_F1_NATIVE_SITES_REFERENCE, person);
}
