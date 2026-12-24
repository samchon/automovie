/** How one frame is seen from another at one second and side, in metres, radians and seconds. */
export interface ITrackEnd {
  /** x, y and z of its origin. */
  readonly place: Float64Array;

  /** Their rates. */
  readonly placeRate: Float64Array;

  /** x, y and z of its first, second and third axis. */
  readonly axes: Float64Array;

  /** Their rates. */
  readonly axesRate: Float64Array;
}
