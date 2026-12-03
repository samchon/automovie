import type { AutoMovieHumanSide } from "@automovie/interface";

export type IWalkLocomoteSwingPlaces = Readonly<
  Record<AutoMovieHumanSide, readonly (number | undefined)[]>
>;
