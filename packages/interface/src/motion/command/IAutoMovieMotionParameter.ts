import type { IAutoMovieMotionPortParameter } from "./IAutoMovieMotionPortParameter";
import type { IAutoMovieMotionScalarParameter } from "./IAutoMovieMotionScalarParameter";
import type { IAutoMovieMotionSecondsParameter } from "./IAutoMovieMotionSecondsParameter";

/** Only an explicit default permits omission at a call. */
export type IAutoMovieMotionParameter =
  | IAutoMovieMotionSecondsParameter
  | IAutoMovieMotionScalarParameter
  | IAutoMovieMotionPortParameter;

export namespace IAutoMovieMotionParameter {
  /** Inclusive authored range. Reject invalid defaults at definition time. */
  export interface INumeric {
    readonly name: string;
    readonly minimum?: number;
    readonly maximum?: number;
    readonly default?: number;
  }
}
