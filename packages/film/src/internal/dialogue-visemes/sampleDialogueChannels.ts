import type {
  IAutoMovieDialogueChannel,
  IAutoMovieHumanVisemeWeights,
} from "@automovie/interface";

/**
 * The value of each channel that a voice moves, by its id.
 *
 * @param channels The channels that the speaker's binding ties to the voice.
 * @param activity How strongly the voice sounds, from zero to one.
 * @param visemes The visemes of the moment, or null for a line without phonemes.
 * @param voiceEffort How far the visemes move a mouth against conversation.
 */
export function sampleDialogueChannels(
  channels: readonly IAutoMovieDialogueChannel[],
  activity: number,
  visemes: IAutoMovieHumanVisemeWeights | null,
  voiceEffort: number,
): Record<string, number> {
  return Object.fromEntries(channels.map((
    { channel, closed = 0, open, visemes: shares },
  ): [string, number] => {
    let share: number = activity;
    if (shares && visemes) {
      share = 0;
      for (const [viseme, weight] of Object.entries(visemes))
        share += (weight ?? 0) * (shares[viseme as keyof typeof shares] ?? 0);
      share = Math.min(1, share * voiceEffort);
    }
    return [channel, closed + (open - closed) * share];
  }));
}
