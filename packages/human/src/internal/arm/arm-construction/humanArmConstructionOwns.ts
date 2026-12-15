import "../../../generation/hand/palm/AutoMovieHumanHandEvents";
import "../../../generation/hand/palm/AutoMovieHumanHandSide";

/**
 * Whether a chain belongs to an arm.
 *
 * @param name Chain name.
 * @returns Whether the arm's construction owns it.
 */
export function humanArmConstructionOwns(name: string): boolean {
  return OWNED.test(name);
}

/**
 * Chains an arm owns.
 */
const OWNED: RegExp = /^(arm|hand|thumb|finger)\./;
