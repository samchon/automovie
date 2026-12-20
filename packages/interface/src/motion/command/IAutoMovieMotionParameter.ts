import type { IAutoMovieMotionBinding } from "./IAutoMovieMotionBinding";
import type { IAutoMovieMotionReceive } from "./IAutoMovieMotionReceive";

/** One named input. Only explicit defaults allow omission at a call. */
export type IAutoMovieMotionParameter =
  | IAutoMovieMotionParameter.ITime
  | IAutoMovieMotionParameter.IScalar
  | {
      readonly type: Exclude<IAutoMovieMotionBinding["type"], "seconds" | "scalar"> | IAutoMovieMotionReceive["kind"];
      readonly name: string;
    };

export namespace IAutoMovieMotionParameter {
  /** Inclusive authored range. Reject invalid defaults at definition time. */
  export interface INumeric {
    readonly name: string;
    readonly minimum?: number;
    readonly maximum?: number;
    readonly default?: number;
  }

  export interface ITime extends INumeric {
    readonly type: "seconds";
    /** Clock commands consume local instants. Phase length parameters consume durations. */
    readonly clock: "local" | "film" | "duration";
  }

  export interface IScalar extends INumeric {
    readonly type: "scalar";
  }
}
