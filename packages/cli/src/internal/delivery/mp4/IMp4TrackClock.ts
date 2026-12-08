/** A movie, track or media header's timescale and duration. */
export interface IMp4TrackClock {
  timescale: number;
  duration: bigint;
}
