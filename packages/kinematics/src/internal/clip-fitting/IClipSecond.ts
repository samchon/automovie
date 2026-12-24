/** One second at which the recording is read. */
export interface IClipSecond {
  /** The second. */
  readonly time: number;

  /** Whether a track without interpolation changes between it and the next one. */
  readonly jumps: boolean;
}
