import type { AutoMovieHumanSide } from "@automovie/interface";

/** Opposite quarter turns point each hand across the back, as in parade rest. */
export const LOWER_BACK_TURN: Readonly<Record<AutoMovieHumanSide, number>> = {
  left: -90,
  right: 90,
};
