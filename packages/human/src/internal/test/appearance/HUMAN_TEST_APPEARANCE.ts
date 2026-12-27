import type { IAutoMovieHumanAppearance } from "@automovie/interface";

/** The same authored finish, cropped hair, paired brows and lashes on each person. */
export const HUMAN_TEST_APPEARANCE: IAutoMovieHumanAppearance = {
  skin: { oiliness: 0.4, wrinkles: 0.5, seed: 3 },
  hair: { style: "crop", length: 18, curl: "I", hairline: "round", color: "brown" },
  browPair: { left: { color: "black" }, right: { color: "black" } },
  lashPair: { left: { color: "black", length: 10 }, right: { color: "black", length: 10 } },
  underwear: { top: "bra", bottom: "boxerBriefs", color: "#124155" },
} as const;
