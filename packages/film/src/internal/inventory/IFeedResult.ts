import type { IFeedTrack } from "./IFeedTrack";

export interface IFeedResult {
  /** One row per track with at least one feed layer, in track order. */
  tracks: IFeedTrack[];

  /** Every texture allocation the shot's feeds hold. */
  targets: number;

  /** Bytes of those allocations. */
  bytes: number;

  /** Most scene passes the feeds add to one frame. */
  passes: number;
}
