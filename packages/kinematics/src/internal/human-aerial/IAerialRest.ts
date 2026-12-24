import type {
  IAutoMovieProjectileState,
  IAutoMovieMotionHumanContactWindow as Window,
} from "@automovie/interface";

/** What brings a flown body to rest after it lands on its trunk or enters water. */
export interface IAerialRest {
  /** The part of the trunk that bears and what it bears on; none in water. */
  readonly bearing?: {
    readonly part: "back" | "chest";
    readonly support: Window.ISupport;
  };

  /** The root and the body's velocity as it lands. */
  readonly touch: IAutoMovieProjectileState;

  /**
   * Dry friction on level ground, a mat that the body sinks into, or water that
   * stops it along its course in the authored time.
   */
  readonly law:
    | {
        readonly type: "slide";
        /** The friction coefficient times gravity, m/s². */
        readonly deceleration: number;
      }
    | {
        readonly type: "cushion";
        /** The mat's undamped frequency under the body, hertz. */
        readonly frequency: number;
        /** Acceleration of the weight it carries, m/s². */
        readonly gravity: number;
      }
    | {
        readonly type: "water";
        /** Seconds from the entry to the stop. */
        readonly seconds: number;
      };
}
