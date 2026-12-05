import type {
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A contact of the key and where it is placed, world metres, or null for one
 * without a place.
 */
export interface ISupportKeyHeelsPlaced {
  contact: IAutoMovieMotionHumanSupport.IContact;
  point: IAutoMovieVector3 | null;
}
