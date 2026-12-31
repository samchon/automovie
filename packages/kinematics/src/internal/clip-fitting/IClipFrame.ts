/** The recording at one second, in its own world. */
export interface IClipFrame {
  /** Second of the recording. */
  readonly time: number;

  /** Whether a track without interpolation changes between this second and the next one. */
  readonly jumps: boolean;

  /** Three numbers for each link: the place of its joint, metres. */
  readonly places: Float64Array;

  /** When true, `places` holds only the three coordinates of the carrier link at offset 0. */
  readonly carrierOnly?: true;

  /** Four numbers for each link: its attitude. */
  readonly turns: Float64Array;

  /** For each link -1 when its own axes are mirrored along `+X` before its attitude turns them, else 1. */
  readonly mirrors: Float64Array;

  /** The recorded number of each channel of the map. */
  readonly numbers: Float64Array;
}
