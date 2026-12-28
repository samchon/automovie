import type { IAutoMovieCompilerLocation } from "../../compiler/IAutoMovieCompilerLocation";
import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";

/**
 * Sets one declared discrete state axis of one environment occurrence at a
 * solved staging instant.
 *
 * Holds the earlier state strictly before {@link at} and {@link to} from
 * {@link at} onward. Two changes targeting the same occurrence and axis at the
 * same instant conflict: both are reported and the first declared wins.
 */
export interface IAutoMovieStagingChangeSet {
  /** Discriminator. */
  readonly type: "set";

  /** Literal change identifier unique within the staging. */
  readonly id: string;

  /** Occurrence path targeting the environment declaration owning {@link axis}. */
  readonly occurrence: readonly [string, ...string[]];

  /** Declared axis name on the targeted environment. */
  readonly axis: string;

  /** Declared state value on {@link axis} active from {@link at} onward. */
  readonly to: string;

  /** Solved staging instant at which the state switches. */
  readonly at: IAutoMovieInstantReference;

  /** Authored source location carried for diagnostics. */
  readonly location?: IAutoMovieCompilerLocation;
}
