import type { IAutoMovieMotionHumanHandToFace } from "../../hand/IAutoMovieMotionHumanHandToFace";

/** Fanning with a prop already in hand, away from the cheek. */
export interface IAutoMovieMotionHumanFanSelfHeld extends Pick<
  IAutoMovieMotionHumanHandToFace.IParams,
  "hand" | "hold" | "manner"
> {
  /** The held fan's subject ID. */
  prop: string;

  /** The working site on the fan. */
  point: string;

  /** Clearance in metres, measured out from the cheek along its normal. */
  distance: number;
}
