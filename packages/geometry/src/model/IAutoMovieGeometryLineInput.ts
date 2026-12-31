import type { ILineStop } from "../internal/model-lines/ILineStop";

/** A line between two holds, whose stops are resolved in one frame, metres. */
export interface IAutoMovieGeometryLineInput {
  /**
   * What the line passes, in order, from one hold to the other.
   *
   * The radius of a round body goes to the centreline of the line and contains any clearance.
   * Its `axis` has unit length.
   */
  readonly stops: readonly [ILineStop.IPoint, ...ILineStop[], ILineStop.IPoint];

  /** Length between the holds, metres, or `null` for a line that is always tight. */
  readonly length: number | null;

  /** As `IAutoMovieModelLine.hangs`. */
  readonly hangs?: readonly number[];

  /**
   * How far the line may leave the declared curve, metres. The places where it leaves a body
   * are found within a part of it.
   *
   * @exclusiveMinimum 0
   */
  readonly within: number;
}
