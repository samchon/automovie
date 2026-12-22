import type { IAutoMovieHumanAppearance } from "@automovie/interface";

/**
 * Lashes of the dressed inspection alone: the lash inspection's standard
 * black 10 mm pair, so both inspections show the same lashes. Like the
 * dressed pigmentation, this is neither a measured appearance nor a default
 * for any subject.
 */
export const HUMAN_DRESSED_LASH_PAIR: IAutoMovieHumanAppearance["lashPair"] = {
  left: { color: "black", length: 10 },
  right: { color: "black", length: 10 },
};
