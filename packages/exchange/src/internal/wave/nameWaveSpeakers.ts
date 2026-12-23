import { WAVE_SPEAKERS } from "./WAVE_SPEAKERS";

/**
 * Name the speaker of each channel. A mask names channels in the order of its
 * bits; a channel past its last bit has no speaker. A header without a mask
 * means the centre for one channel and left and right for two.
 *
 * @reference Microsoft, WAVEFORMATEXTENSIBLE, `dwChannelMask`: more bits than
 *   channels leave the last ones unused, and more channels than bits have no
 *   position.
 */
export function nameWaveSpeakers(
  channels: number,
  mask: number | null,
): (string | null)[] {
  const named: string[] =
    mask === null
      ? channels === 1
        ? ["front-center"]
        : channels === 2
          ? ["front-left", "front-right"]
          : []
      : WAVE_SPEAKERS.filter(
          (_: string, bit: number): boolean => ((mask >>> bit) & 1) === 1,
        );
  return Array.from(
    { length: channels },
    (_: unknown, channel: number): string | null => named[channel] ?? null,
  );
}
