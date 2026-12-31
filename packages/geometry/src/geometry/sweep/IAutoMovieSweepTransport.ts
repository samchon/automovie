import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

/**
 * Reusable spine transport with writable control arrays and packed point,
 * tangent and frame queries.
 *
 * Write the full authored arrays and update before the first query or after any
 * edit. Query output belongs to the supplied array. Use numeric chord
 * parameters with a defined normalized value.
 */
export interface IAutoMovieSweepTransport {
  /** Number of control points fixed when storage is created. */
  count: number;

  /** Writable packed metre XYZ controls, three per point in spine order. */
  points: Float64Array;

  /**
   * Writable XYZ direction used to seed the first section axis after projection
   * perpendicular to the starting tangent.
   */
  normal: Float64Array;

  /**
   * Writable XYZ departure direction. An all-zero sentinel uses the spline's
   * first derivative direction.
   */
  start: Float64Array;

  /**
   * Writable XYZ arrival direction. An all-zero sentinel uses the spline's last
   * derivative direction.
   */
  end: Float64Array;

  /**
   * Recompile the path and optional frame table from the current control
   * buffers.
   *
   * @throws Error when all controls lie in one place.
   */
  update(): void;

  /**
   * Compile the current controls, and tell where they turn back or fall together and
   * where the normal gives no first axis.
   *
   * It fails only when all controls lie in one place.
   */
  updateChecked(): IAutoMovieResult<null, IAutoMovieGeometryError, null>;

  /**
   * Return the current control-polygon length in metres, used to scale the
   * normalized chord coordinate.
   *
   * @returns Current control-polygon length in metres.
   */
  length(): number;

  /**
   * Write three model-metre scalars of the compiled spine point at the clamped
   * chord parameter.
   *
   * @param u Normalized chord coordinate, clamped to [0, 1].
   * @param out Borrowed destination with three writable scalars from at.
   * @param at Scalar starting offset in out.
   */
  point(u: number, out: Float64Array, at: number): void;

  /**
   * Write the unit tangent in increasing chord-parameter direction. Where the path
   * turns back, that is the direction in which it goes on.
   *
   * @param u Normalized chord coordinate, clamped to [0, 1].
   * @param out Borrowed destination with three writable scalars from at.
   * @param at Scalar starting offset in out.
   */
  tangent(u: number, out: Float64Array, at: number): void;

  /**
   * Write twelve scalars as origin, first axis, second axis and normal. Frame
   * queries require transport compiled with frames. The first axis follows the
   * path without turning about it, within 0.05 degrees over the whole path
   * except beside a cusp or a turn too tight for the frame table.
   *
   * @param u Normalized chord coordinate, clamped to [0, 1].
   * @param out Borrowed destination with twelve writable scalars from at.
   * @param at Scalar starting offset in out.
   * @throws Error when the transport carries no frame there.
   */
  frame(u: number, out: Float64Array, at: number): void;
}
