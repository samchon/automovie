import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieStagingPredicate } from "../condition/IAutoMovieStagingPredicate";
import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";
import type { IAutoMovieStagingInterval } from "../term/IAutoMovieStagingInterval";

/** A coordinate that keeps its value for a time. */
export interface IAutoMovieStagingChangeLock extends IAutoMovieCompilerNode {
  /** The variant. */
  readonly type: "lock";

  /** When it is locked. */
  readonly during: IAutoMovieStagingInterval;

  /** The coordinates. They keep the values that they have at the begin. */
  readonly coordinates: readonly IAutoMovieCoordinateReference[];

  /** It is only locked while this is true. Absent, always. */
  readonly while?: IAutoMovieStagingPredicate;
}
