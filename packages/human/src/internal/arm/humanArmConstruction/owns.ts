import "../../../generation/AutoMovieHumanHandEvents";
import "../../../generation/AutoMovieHumanHandSide";

export function owns(name: string): boolean {
  return OWNED.test(name);
}

/*
 * Chains an arm owns.
 */
const OWNED: RegExp = /^(arm|hand|thumb|finger)\./;
