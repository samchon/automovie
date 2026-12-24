/** How fast the recording changes at one of its seconds. */
export interface IClipRate {
  /** Three numbers for each link, metres per second. */
  readonly places: Float64Array;

  /** Three numbers for each link: turning speed in world axes, radians per second. */
  readonly turning: Float64Array;

  /** Change of each number of a channel per second. */
  readonly numbers: Float64Array;
}
