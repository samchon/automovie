import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

/** One stance of a bar exercise, named by its event and the seconds of the move into it. */
export interface IBarStance {
  /** The instant the stance is reached. */
  event: string;

  /** Seconds the move into the stance takes. */
  seconds: number;

  /** The holds, the limbs let go and the posture preferred. */
  stance: Omit<IAutoMovieMotionHumanBase.IHangStance<string>, "time">;
}
