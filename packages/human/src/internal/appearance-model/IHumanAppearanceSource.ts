import type { IAutoMovieHumanAppearance } from "@automovie/interface";

/**
 * The authored hair of one person. An omitted group draws nothing. Only the
 * seed of the skin finish is read, for where the hairs stand and which of them are
 * white. The finish itself and garments have their own layers.
 */
export type IHumanAppearanceSource = Partial<
  Pick<IAutoMovieHumanAppearance, "attachments" | "browPair" | "hair" | "lashPair" | "skin">
>;
