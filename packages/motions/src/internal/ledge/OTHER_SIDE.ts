import type { AutoMovieHumanSide } from "@automovie/interface";

export const OTHER_SIDE: Readonly<Record<AutoMovieHumanSide, AutoMovieHumanSide>> = {
  left: "right",
  right: "left",
};
