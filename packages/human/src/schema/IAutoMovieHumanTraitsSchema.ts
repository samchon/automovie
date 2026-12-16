import type { IAutoMovieHumanTraits } from "@automovie/interface";

/**
 * Introductory Human authoring input for typia validation. Supply a sex and
 * reference population, age in years and normalized build offsets. Stature is
 * measured in millimetres or null to request a reference median. Skin tone is
 * optional.
 */
export type IAutoMovieHumanTraitsSchema = IAutoMovieHumanTraits;
