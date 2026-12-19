import type { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";

/** What a full magazine's rounds add, kilograms, by kind. */
export const MAGAZINE_ROUNDS: Readonly<Record<AutoMovieArchetypeMagazine.Kind, number>> = {
  pistol: 0.237,
  rifle: 0.357,
};
