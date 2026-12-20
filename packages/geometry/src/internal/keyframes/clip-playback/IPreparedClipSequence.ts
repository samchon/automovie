import type { IClipSequenceCandidate } from "./IClipSequenceCandidate";
import type { IPreparedTracks } from "./IPreparedTracks";

/** A clip sequence's admitted clips and the winning-track choice of each channel. */
export interface IPreparedClipSequence {
  /** The channel keys of every track, in order of first appearance. */
  keys: readonly string[];

  /** Each clip's prepared tracks, by its place in the sequence. */
  clips: readonly IPreparedTracks[];

  /**
   * Each clip's clocks as sequence clocks, by clip place then clock index.
   * Clocks of any clips on exactly equal key times share one sequence clock,
   * so their segment at one folded time is searched once.
   */
  clocks: readonly (readonly number[])[];

  /**
   * Each channel's latest started track at a shot time, by the channel's
   * place among `keys`. `ordinals` is one sample's shared start searches,
   * fresh per sample when `shared`, otherwise `undefined`.
   */
  select: readonly ((
    t: number,
    ordinals: number[] | undefined,
  ) => IClipSequenceCandidate | undefined)[];

  /** Whether channels share start searches within a sample. */
  shared: boolean;
}
