import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Where the hands approach the instrument from, with each hand's first second. */
export interface IEntryApproach {
  point: IAutoMovieVector3;
  hands: Partial<Record<AutoMovieHumanSide, number>>;
}
