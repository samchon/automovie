import type { AutoMovieStagingUnit } from "../term/AutoMovieStagingUnit";

/** One coordinate of an admitted rig. */
export interface IAutoMovieResolvedCoordinate {
  /** Joint or channel. */
  readonly of: string;

  /** Axis of the joint, or `null` for a channel. */
  readonly axis: string | null;

  /** Number of the link that it moves, -1 for a channel. */
  readonly link: number;

  /** How it acts. */
  readonly motion: "turn" | "slide" | "swing-x" | "swing-y" | "twist" | "channel";

  /** Unit of its value. */
  readonly unit: AutoMovieStagingUnit;

  /** Least value, or negative infinity. */
  readonly least: number;

  /** Greatest value, or infinity. */
  readonly most: number;

  /** Rest value. */
  readonly rest: number;

  /** What narrows its bounds, or `null` when nothing does. */
  readonly by: IAutoMovieResolvedCoordinate.IBy | null;
}
export namespace IAutoMovieResolvedCoordinate {
  /** Bounds over the value of another coordinate. */
  export interface IBy {
    /** Number of the other coordinate. */
    readonly coordinate: number;

    /** Its value, the least and the greatest one there in turn, its value rising. */
    readonly rows: Float64Array;
  }
}
