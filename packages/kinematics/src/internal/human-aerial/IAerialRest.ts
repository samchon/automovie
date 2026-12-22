import type {
  IAutoMovieMotionHumanContactWindow as Window,
  IAutoMovieProjectileState,
} from "@automovie/interface";

/** What brings a body that has landed on its trunk to rest. */
export interface IAerialRest {
  /** The part of the trunk that bears. */
  readonly part: "back" | "chest";

  /** What it bears on. */
  readonly support: Window.ISupport;

  /** The root and the body's velocity as it lands. */
  readonly touch: IAutoMovieProjectileState;

  /** Dry friction on level ground, or a mat that the body sinks into. */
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
      };
}
