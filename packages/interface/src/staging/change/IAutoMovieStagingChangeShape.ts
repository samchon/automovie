import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieStagingInterval } from "../term/IAutoMovieStagingInterval";

/**
 * A loose part that takes another rest shape over a time, such as one that is blown up,
 * pressed or formed.
 *
 * Its rest places go evenly from the old ones to the new ones. Where the part then lies
 * still follows from what holds it and presses on it.
 */
export interface IAutoMovieStagingChangeShape extends IAutoMovieCompilerNode {
  /** The variant. */
  readonly type: "shape";

  /** When it takes the new shape. It keeps it afterwards. */
  readonly during: IAutoMovieStagingInterval;

  /** The body. */
  readonly body: string;

  /** Id of its loose part. */
  readonly loose: string;

  /**
   * The new places of its points at rest as x, y, z in turn, metres, in the order and in
   * the frame in which the rig states the old ones.
   */
  readonly rest: Float64Array;
}
