import type {
  AutoMovieFacialRegion,
  AutoMovieHumanSide,
} from "@automovie/interface";

/** Where a facial channel lies on the person. */
export interface IFacialChannelPlace {
  readonly region: AutoMovieFacialRegion;

  /** The person's side, or null for a channel that is no half of a pair. */
  readonly side: AutoMovieHumanSide | null;
}
