import type { IAutoMovieVector3 } from "@automovie/interface";

/** One subject's contribution to an event's world-space sound source. */
export interface ISoundSubjectSample {
  /** Modeled centre in metres, borrowed by temporary subject records. */
  centroid: IAutoMovieVector3;

  /** Equal-source member count from the compiled subject. */
  count: number;

  /** Modeled mean squared radius about the centre, in square metres. */
  variance: number;

  /** Model id each member places. */
  model: string;

  /** Largest absolute scale component of the placed model. */
  scale: number;

  /** Whether a node translation or formation cue supplies live motion. */
  moving: boolean;
}
