import type { IAutoMovieSoundLayout } from "@automovie/interface";

/**
 * The weight of each channel's energy in the loudness: 1.41 for a loudspeaker
 * beside the listener, below 30 degrees of elevation and from 60 to 120 degrees
 * to the side, none for low-frequency effects, and 1 for every other. Channels
 * without declared places weigh 1.
 *
 * @reference ITU-R BS.1770-5, Annex 3, Table 4,
 *   https://www.itu.int/dms_pubrec/itu-r/rec/bs/R-REC-BS.1770-5-202311-I!!MSW-E.docx
 */
export function channelWeights(
  channels: number | readonly IAutoMovieSoundLayout.ISpeaker[],
): number[] {
  if (typeof channels === "number")
    return Array.from({ length: channels }, (): number => 1);
  return channels.map(
    ({ azimuthDegrees, elevationDegrees, lowFrequencyEffects }): number => {
      if (lowFrequencyEffects) return 0;
      const aside: number = Math.abs(azimuthDegrees);
      return Math.abs(elevationDegrees ?? 0) < 30 && aside >= 60 && aside <= 120
        ? 1.41
        : 1;
    },
  );
}
