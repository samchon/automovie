import type { IAutoMovieMotionHumanBreath } from "./IAutoMovieMotionHumanBreath";

/** Quiet breathing over whatever a person does. */
export interface IAutoMovieMotionHumanLayerBreath
  extends IAutoMovieMotionHumanBreath.IOptions {
  /** The variant's tag. */
  type: "breath";
}
