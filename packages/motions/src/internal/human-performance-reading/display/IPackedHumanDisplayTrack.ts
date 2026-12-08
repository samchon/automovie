import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * One performer's packed display rows in row-major `(frame, sample, row, lane)`
 * order, matching the `#4795 §5` / `#4776` (`IInstancedPolygonTrack`) layout.
 *
 * `values` holds `frames * offsets.length * (order.length + 1) * 8` numbers.
 * Rows `0..order.length - 1` hold each demanded bone's world rigid frame
 * `[tx, ty, tz, 0, qx, qy, qz, qw]`, and row `order.length` holds the
 * performer's root transform `[tx, ty, tz, compression, qx, qy, qz, qw]`.
 */
export interface IPackedHumanDisplayTrack {
  /** Performer subject id. */
  readonly subject: string;

  /** Frame rate in frames per second. */
  readonly rate: number;

  /** Film second of frame 0. */
  readonly start: number;

  /** Count of prepared frames in `values`. */
  readonly frames: number;

  /** Exact final film second when the last interval is shorter than `1 / rate`. */
  readonly duration?: number;

  /** Sub-frame sample offsets in frame units (`[0]` for one sample per frame). */
  readonly offsets: readonly number[];

  /** Emitted bone names in row order `0..P-1`. */
  readonly order: readonly AutoMovieHumanoidBone[];

  /** Packed display rows in row-major `(frame, sample, row, lane)` order. */
  readonly values: Float64Array | Float32Array;
}
