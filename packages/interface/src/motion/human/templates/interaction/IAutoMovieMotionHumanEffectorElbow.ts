import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/** An elbow's point. */
export interface IAutoMovieMotionHumanEffectorElbow {
  /** The variant's tag. */
  type: "elbow";
  /** The elbow. */
  side: AutoMovieHumanSide;
}
