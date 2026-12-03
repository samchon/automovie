import type { IAutoMovieMotionHumanFormation } from "./IAutoMovieMotionHumanFormation";

/**
 * Speed marks, each the speed the frame changes to from a film second on, the
 * last held until it brakes to a stop at the path's end.
 */
export interface IAutoMovieMotionHumanFormationMarkedSpeed {
  /** Discriminator: speed marks. */
  type: "marks";

  /** The speed marks, in film order. */
  marks: readonly IAutoMovieMotionHumanFormation.IMark[];

  /** Absent from speed marks. */
  speed?: never;
}
