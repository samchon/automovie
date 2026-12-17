import type { IAutoMovieHumanPigmentation } from "@automovie/interface";

/**
 * Skin and iris pigment of the dressed inspection alone. These are inspection
 * choices inside the admitted contract, not measurements of the subject. They
 * are neither F1's pigmentation nor a default for any subject: generation
 * never reads them.
 *
 * - Melanin: Own, inside the 0.013 to 0.063 fraction Jacques (1998) measured
 *   in lightly pigmented adults.
 * - Eumelanin share: the 0.7 Donner and Jensen (2006) illustrate.
 * - Haemoglobin: Own, inside their 0.001 to 0.1 model range.
 * - Iris: Own. Hazel differs from the prepared globe's brown, so a capture
 *   shows whether the iris paint reached both globes.
 */
export const HUMAN_DRESSED_PIGMENTATION: IAutoMovieHumanPigmentation = {
  melanin: 0.05,
  eumelaninShare: 0.7,
  haemoglobin: 0.012,
  iris: "hazel",
};
