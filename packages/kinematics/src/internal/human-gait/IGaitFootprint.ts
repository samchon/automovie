import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** One footprint of a route, before its time is known. */
export interface IGaitFootprint {
  side: AutoMovieHumanSide;
  place: IAutoMovieRigidTransform;

  /**
   * The metres of walking whose time the step takes: its own advance along a
   * leg, or the gait's step where the body turns or closes sideways.
   */
  length: number;
}
