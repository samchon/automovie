/** How fast the rig changes at one second of the recording, for each of its seconds. */
export interface IClipPoseRate {
  /** Velocity of the root link in the axes of its frame, metres per second. */
  readonly travel: Float64Array;

  /** Velocity on arrival at a continuous corner, if different. */
  readonly incomingTravel?: Float64Array;

  /** Turning speed of the root link in the axes of its frame, radians per second. */
  readonly turning: Float64Array;

  /** The rate of each coordinate. */
  readonly values: Float64Array;
}
