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

  /**
   * Alternate about zero, starting at the single stated key. Its values and
   * optional time offset are literal numbers. Name an instant or edge and use
   * an eased pace without passing through the extrema. Each extremum is at
   * rest. Omit rates and incoming values. Absent, use the listed keys alone.
   */
  readonly oscillation?: IAutoMovieStagingKeys.IOscillation;

  /** How time runs between the keys. A keyed pace joins them by cubics. */
  readonly pace: IAutoMovieStagingPace;

  /** Id of a symmetry of the rig through which the keys are read. */
  readonly symmetry?: string;

  /**
   * Greatest error of a coordinate that turns, degrees, and of one that slides,
   * metres. An absent member is the staging's.
   */
  readonly tolerance?: IAutoMovieStagingTolerance;
}
export namespace IAutoMovieStagingKeys {
  /** A sequence of alternating extrema one half-period apart. */
  export interface IOscillation {
    /**
     * Seconds between successive extrema on the same side.
     *
     * @exclusiveMinimum 0
     */
    readonly period: number;

    /**
     * Number of complete periods.
     *
     * @minimum 1
     * @maximum 100000
     * @multipleOf 1
     */
    readonly cycles: number;

    /**
     * Fraction of each excursion retained one period later. Each half-period
     * retains the square root of this fraction. One preserves the excursion.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    readonly retention: number;

    /** End at zero instead of the final extremum. Absent or false, keep it. */
    readonly settle?: boolean;
  }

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
  }
}
