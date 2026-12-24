/** A rig in one pose, in the numbers of its coordinates and links. */
export interface IPosedRig {
  /** Value of each coordinate, degrees and metres, or the unit of a channel. */
  readonly values: Float64Array;

  /** Seven numbers for each link in the frame of the model: its origin and its unit quaternion. */
  readonly frames: Float64Array;
}
