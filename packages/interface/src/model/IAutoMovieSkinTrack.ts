import type { IAutoMovieSkinSurface } from "./IAutoMovieSkinSurface";

/**
 * The solved surfaces of one skin over time.
 *
 * Between two keys the drawing blends their surfaces. A single key draws the same surface
 * everywhere. Only the keys and their stated holds guarantee a solved surface at a given time.
 */
export interface IAutoMovieSkinTrack {
  /** Id of the part of the model that has the skin. */
  readonly part: string;

  /** Vertices that the correctives can move or shade, increasing. The entries of a surface follow them. */
  readonly reach: Int32Array;

  /**
   * The surfaces in the order of their seconds. Two at one second are both sides of a jump.
   *
   * @minItems 1
   */
  readonly keys: readonly IAutoMovieSkinTrack.IKey[];
}
export namespace IAutoMovieSkinTrack {
  /** The surface at one second. */
  export interface IKey {
    /** The second on the clock of the motion. */
    readonly second: number;

    /**
     * End of the span over which the solver proves this surface unchanged, in staging seconds.
     * Includes the outgoing side here and the incoming side there. Never crosses a jump or a
     * gap in the body's life. Absent when only the key itself is known, even for equal ends.
     */
    readonly heldUntil?: number;

    /** The surface. */
    readonly surface: IAutoMovieSkinSurface;
  }
}
