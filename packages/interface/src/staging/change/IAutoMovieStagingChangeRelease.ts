import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieStagingInterval } from "../term/IAutoMovieStagingInterval";

/**
 * A body that is given to weight, touch and its own joints for a time, such as one that is
 * struck and falls.
 *
 * It begins with the pose and the speeds that it has, and goes back to its statements at
 * the end. Its root is never driven: only what touches or holds the body carries it.
 */
export interface IAutoMovieStagingChangeRelease extends IAutoMovieCompilerNode {
  /** The variant. */
  readonly type: "release";

  /** When it is released. */
  readonly during: IAutoMovieStagingInterval;

  /** The body. */
  readonly body: string;

  /**
   * Joints that are released, by their id in the rig. Absent, all of them and the root.
   */
  readonly joints?: readonly string[];

  /**
   * States that the joints work toward the values which the statements give them, within
   * the strength that the rig states. Absent, they hang by their own springs, damping and
   * friction alone.
   */
  readonly toward?: IAutoMovieStagingChangeRelease.IDrive;
}
export namespace IAutoMovieStagingChangeRelease {
  /** How firmly a released joint works toward its stated value. */
  export interface IDrive {
    /**
     * Newton metres per radian or newtons per metre. Absent, each joint reaches its value
     * as fast as its strength allows.
     *
     * @exclusiveMinimum 0
     */
    readonly stiffness?: number;

    /**
     * Newton metres per radian per second or newtons per metre per second. Absent, 0.
     * It is read with a `stiffness` alone.
     *
     * @minimum 0
     */
    readonly damping?: number;
  }
}
