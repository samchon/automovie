import type { AutoMovieHumanSide } from "@automovie/interface";

export interface IJumpTakeoffSupportRefusalNearest {
  side: AutoMovieHumanSide;
  start: number;
  end: number;
  distance: number;
}
