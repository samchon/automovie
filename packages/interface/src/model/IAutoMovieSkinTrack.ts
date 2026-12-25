import type { IAutoMovieSkinSurface } from "./IAutoMovieSkinSurface";

/**
 * The solved surfaces of one skin over time.
 *
 * Between two keys the surface is their straight blend, so whoever draws it solves nothing. A
 * single pose is a track with one key, which holds at every second.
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

    /** The surface. */
    readonly surface: IAutoMovieSkinSurface;
  }
}
