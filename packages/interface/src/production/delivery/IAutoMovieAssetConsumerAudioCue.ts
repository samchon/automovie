/** The `kind: "audio-cue"` variant of `IAutoMovieAssetConsumer`. */
export interface IAutoMovieAssetConsumerAudioCue {
  /** Film audio cue whose `asset` field names this path. */
  kind: "audio-cue";

  /** Exact audio cue id. */
  id: string;
}
