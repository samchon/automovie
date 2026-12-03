import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";

/** A knee's front. */
export interface IAutoMovieMotionHumanEffectorKnee {
  /** The variant's tag. */
  type: "knee";
  /** The knee. */
  side: AutoMovieHumanSide;
}
