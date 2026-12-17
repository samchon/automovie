import type { IAutoMovieHumanAppearance } from "@automovie/interface";

/**
 * Scalp hair and brows to draw. Omitted hair shows the bare scalp and
 * omitted brows the original skin. Lashes, skin finish and underwear are
 * not read.
 */
export type IHumanAppearanceChoice = Partial<Pick<IAutoMovieHumanAppearance, "hair" | "browPair">>;
