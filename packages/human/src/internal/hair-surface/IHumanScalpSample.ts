import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Contact on the generated head in figure coordinates. */
export interface IHumanScalpSample {
  /** Exact hit on the skin triangle in metres. */
  readonly position: AutoMovieVector3Tuple;
  /** Outward unit surface normal. */
  readonly normal: AutoMovieVector3Tuple;
  /** Unit surface tangent from the hairline toward the crown. */
  readonly tangent: AutoMovieVector3Tuple;
}
