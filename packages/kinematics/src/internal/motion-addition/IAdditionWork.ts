import type {
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AdditionStatement } from "./AdditionStatement";
import type { IAdditionUse } from "./IAdditionUse";

/** An addition that lasts, with everything that is known before its law is written. */
export interface IAdditionWork {
  /** Number of the statement. */
  readonly statement: number;

  /** What it states. */
  readonly addition: AdditionStatement;

  /** Second at which it begins. */
  readonly begin: number;

  /** Second at which it ends. */
  readonly end: number;

  /** The coordinates that it changes, without those of weight 0. */
  readonly uses: readonly IAdditionUse[];

  /** Numbers of the targets that are frames. */
  readonly frames: readonly number[];

  /** The coordinate ahead of a law that trails, else `null`. */
  readonly ahead: IAutoMovieResolvedCoordinateUse | null;

  /** The period of a wave or the keys, or the second at which a swing starts. Else `null`. */
  readonly given: IAutoMovieStagedCurve | number | null;

  /** What scales the law over its interval, each exact. The ramp is the last one. */
  readonly scales: readonly IAutoMovieStagedCurve[];

  /** How often its writing leaves an error. */
  readonly steps: number;
}
