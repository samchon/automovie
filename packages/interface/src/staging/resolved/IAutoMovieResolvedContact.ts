import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/** A place where something bears on some bodies, in world axes. */
export interface IAutoMovieResolvedContact {
  /** Number of the relation. */
  readonly relation: number;

  /**
   * Corners of the region where it can press, metres. One point presses there
   * alone.
   *
   * @minItems 1
   */
  readonly corners: readonly IAutoMovieVector3[];

  /**
   * Corners of the part of it on which the body presses by habit, metres. The
   * mass is moved over this part where that is possible, and never beyond
   * `corners`. `null` when the rig states none.
   */
  readonly habit: readonly IAutoMovieVector3[] | null;

  /** Unit direction in which it can push. `null` can push and pull any way. */
  readonly normal: IAutoMovieVector3 | null;

  /** Coefficient of friction, or `null` when it is unknown. */
  readonly friction: number | null;

  /** Greatest force along the normal, newtons. `null` when no limit is stated. */
  readonly most: number | null;

  /**
   * Greatest force against the normal, newtons, by which it holds on. 0 when it only
   * bears, `null` when nobody states it.
   */
  readonly pull: number | null;

  /** Its declared part of the whole load, 0 to 1, or `null` when it is open. */
  readonly share: number | null;

  /** Its declared force along the normal, newtons, or `null` when it is open. */
  readonly force: number | null;
}
