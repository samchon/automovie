import type { IAutoMovieVector3, AutoMovieHumanSide } from "@automovie/interface";

export interface IEntryApproach {
  point: IAutoMovieVector3;
  hands: Partial<Record<AutoMovieHumanSide, number>>;
}
