import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieStagingStatement } from "../IAutoMovieStagingStatement";
import type { IAutoMovieStagingValue } from "../IAutoMovieStagingValue";
import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";
import type { IAutoMovieStagingPace } from "../term/IAutoMovieStagingPace";
import type { IAutoMovieStagingTolerance } from "../term/IAutoMovieStagingTolerance";

/**
 * Values of a body's coordinates that are wanted at moments.
 *
 * A coordinate that no key names is open: relations and goals decide it,
 * then a base, and its rest value counts last.
 */
export interface IAutoMovieStagingKeys
  extends IAutoMovieCompilerNode, IAutoMovieStagingStatement.IWish {
  /** The variant. */
  readonly type: "keys";

  /** The body. */
  readonly body: string;

  /**
   * The keys. Between two keys that both name a coordinate it follows `pace`. The first
   * one is the begin of the statement and the last one its end. Between them those of
   * different coordinates may be listed in any order. Those of one coordinate follow each
   * other as they are listed, except where their distance in time is stated.
   *
   * @minItems 1
   */
  readonly keys: readonly IAutoMovieStagingKeys.IKey[];

  /** How time runs between the keys. A keyed pace joins them by cubics. */
  readonly pace: IAutoMovieStagingPace;

  /** Id of a symmetry of the rig through which the keys are read. */
  readonly symmetry?: string;

  /**
   * Greatest error of a coordinate that turns, degrees, and of one that slides,
   * metres. An absent member is the staging's.
   */
  readonly tolerance?: IAutoMovieStagingTolerance;

  /**
   * How a coordinate behaves across keys that omit it after an earlier key named it.
   *
   * - `interpolate` (default, and when absent): interpolate directly between keys
   *   that name the coordinate; after its last key the coordinate is open.
   * - `carry`: hold the last declared value of each coordinate at every later key
   *   that omits it, through the end of the statement, until a later key gives a new
   *   value or releases it.
   */
  readonly hold?: "interpolate" | "carry";
}
export namespace IAutoMovieStagingKeys {
  /** The values at one moment. */
  export interface IKey {
    /** When. */
    readonly at: IAutoMovieInstantReference;

    /**
     * The coordinates and their values.
     *
     * @minItems 1
     */
    readonly values: readonly IAutoMovieStagingValue[];

    /**
     * Coordinates to release from being carried from this key onward when `hold`
     * is `"carry"`. Absent or empty, none.
     */
    readonly release?: readonly Pick<IAutoMovieStagingValue, "of" | "axis">[];
  }
}
