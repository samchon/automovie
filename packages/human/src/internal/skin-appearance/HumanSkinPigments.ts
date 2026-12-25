import type { IAutoMovieHumanPigmentation } from "@automovie/interface";

/** What the colour of the skin follows from: its pigments, and its layers and blood where the person states them. */
export type HumanSkinPigments = Pick<
  IAutoMovieHumanPigmentation,
  "epidermisMm" | "eumelaninShare" | "haemoglobin" | "melanin" | "oxygenation"
>;
