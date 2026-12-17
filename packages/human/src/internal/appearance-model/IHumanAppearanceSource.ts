import type { IAutoMovieHumanAppearance } from "@automovie/interface";

/**
 * The authored hair of one person. An omitted group draws nothing. Skin finish
 * and garments have their own layers.
 */
export type IHumanAppearanceSource = Partial<
  Pick<IAutoMovieHumanAppearance, "browPair" | "hair" | "lashPair">
>;
