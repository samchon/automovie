import type { AutoMovieArchetypeSmoking } from "../../models/props/equipment/AutoMovieArchetypeSmoking";
import { createCigaretteArchetype } from "./createCigaretteArchetype";
import { createLighterArchetype } from "./createLighterArchetype";

/** The named producer selected by each saved kind. */
export const SMOKING_PRODUCERS = {
  cigarette: createCigaretteArchetype,
  lighter: createLighterArchetype,
} as const satisfies Readonly<
  Record<AutoMovieArchetypeSmoking.Kind, unknown>
>;
