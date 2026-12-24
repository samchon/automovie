import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** How a fluid that streams past pushes a link. */
export interface IAutoMovieRigFlow {
  /**
   * Push on a face that meets the stream squarely, as a multiple of
   * `½ density speed² area`. Absent, each face has that of a plate with the sides of its
   * solid: 1.15 for a square one, 2 for a long strip.
   *
   * @minimum 0
   */
  readonly face?: number;

  /**
   * Sides that are pushed otherwise, such as the hollow one of a bowl. The number of a side
   * holds for a stream that comes straight against it, and `face` for one that comes across
   * all of them or from behind. Between them a side counts by the square of the cosine
   * between `out` and the way that the stream comes from, so nothing jumps. Shares that add
   * up to more than 1 are divided by their sum. Absent, `face` holds on every side.
   *
   * @minItems 1
   */
  readonly sides?: readonly IAutoMovieRigFlow.ISide[];

  /**
   * The same for its round solids. Absent, it follows from their size, the speed
   * and the viscosity.
   *
   * @minimum 0
   */
  readonly round?: number;

  /** Whether its own spin lifts it. Absent, it does. */
  readonly spin?: boolean;
}
export namespace IAutoMovieRigFlow {
  /** What one side of a link meets. */
  export interface ISide {
    /** Unit direction out of that side, in the frame of the link. */
    readonly out: IAutoMovieVector3;

    /**
     * Push on a face that meets a stream against this side squarely, as `face` of the link
     * states it.
     *
     * @minimum 0
     */
    readonly face: number;
  }
}
