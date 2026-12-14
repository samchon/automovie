import type { IPreparedTrack } from "./IPreparedTrack";

/** One clip's track bidding for a channel of a clip sequence. */
export interface IClipSequenceCandidate {
  /** The clip's place in the sequence. */
  clip: number;

  track: IPreparedTrack;
}
