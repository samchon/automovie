import type { IPlaybackShot } from "./IPlaybackShot";

/** Fields needed by a stand-alone player without access to the request. */
export interface IPlaybackTimeline {
  /** Manifest schema. */
  readonly version: number;
  /** Required interval convention. */
  readonly interval: string;
  /** Playback rule after the final sample. */
  readonly terminal: string;
  /** Output frames per second. */
  readonly frameRate: Record<"numerator" | "denominator", number>;
  /** Ordered, disjoint shot documents. */
  readonly shots: IPlaybackShot[];
}
