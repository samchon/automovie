import { AutoMovieArchetypeCigarette } from "../../props/AutoMovieArchetypeCigarette";
import { AutoMovieArchetypeLighter } from "../../props/AutoMovieArchetypeLighter";
import type { AutoMovieArchetypeSmoking } from "../../props/AutoMovieArchetypeSmoking";

/** The named producer selected by each saved kind. */
export const SMOKING_PRODUCERS = {
  cigarette: AutoMovieArchetypeCigarette.create,
  lighter: AutoMovieArchetypeLighter.create,
} as const satisfies Readonly<
  Record<AutoMovieArchetypeSmoking.Kind, unknown>
>;
