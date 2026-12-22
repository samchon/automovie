import type { poseKeys } from "../human-action/poseKeys";

type Track = NonNullable<ReturnType<typeof poseKeys>>;

/** One track of several that run over the same time, each with joints of its own. */
export function joinDigitTracks(first: Track, ...others: readonly Track[]): Track {
  if (!others.length) return first;
  const tracks: readonly Track[] = [first, ...others];
  return {
    ...first,
    rates: new Map(tracks.flatMap((track) => [...track.rates])),
    read: (second, left) => ({ frame: null, joints: tracks.flatMap((track) => track.read(second, left).joints) }),
    jointRates: (second, left) => tracks.flatMap((track) => track.jointRates(second, left)),
  };
}
