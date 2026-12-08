import type { AutoMovieHumanSide } from "@automovie/interface";

/** The opposite side of each side. */
export const OTHER_SIDE: Readonly<Record<AutoMovieHumanSide, AutoMovieHumanSide>> = {
  left: "right",
  right: "left",
};
