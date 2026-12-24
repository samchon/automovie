/** The second rates of a track at one second and side, in metres, radians and seconds. */
export interface ITrackBend {
  /** Of x, y and z of its origin. */
  readonly place: Float64Array;

  /** Of x, y and z of its first, second and third axis. */
  readonly axes: Float64Array;
}
