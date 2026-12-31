import type { IClipNumber } from "./IClipNumber";

/**
 * Which of the mapped numbers are lines or cubics between their keys, so that their own rates are known.
 *
 * One of a rotation is none, because it is a part of four numbers that are brought to unit length.
 */
export function listNativeChannels(numbers: readonly IClipNumber[] | undefined): ReadonlySet<number> {
  return new Set((numbers ?? []).flatMap(({ track: { interpolation, times, channel } }, index) =>
    interpolation !== "step" && times.length > 1 && (channel.kind !== "node" || channel.path !== "rotation")
      ? [index]
      : []));
}
