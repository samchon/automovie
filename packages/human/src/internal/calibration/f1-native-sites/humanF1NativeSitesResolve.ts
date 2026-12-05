import type { AutoMovieHumanF1NativeSites } from "../../../generation/AutoMovieHumanF1NativeSites";
import "../../../generation/AutoMovieHumanF1Placing";

import { HUMAN_F1_NATIVE_SITES_REFERENCE } from "./HUMAN_F1_NATIVE_SITES_REFERENCE";
import { humanF1NativeSitesCarry } from "./humanF1NativeSitesCarry";

/**
 * A person's sites: the reference's carried by the person's runs.
 *
 * @evidence contracts/development/implementation.md#principled-implementation Delegates to `carry` from the one reference evaluation.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One call.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Nothing is re-fitted to the person.
 * @evidence contracts/development/implementation.md#efficient-algorithms As `carry`.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Shares `REFERENCE`.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources As `carry`.
 */
export function humanF1NativeSitesResolve(person: AutoMovieHumanF1NativeSites.IInput): AutoMovieHumanF1NativeSites.ISites {
  return humanF1NativeSitesCarry(HUMAN_F1_NATIVE_SITES_REFERENCE, person);
}
