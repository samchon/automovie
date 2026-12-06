import type { IClipSequenceCandidate } from "./IClipSequenceCandidate";
import type { IPreparedClipSequence } from "./IPreparedClipSequence";
import type { IPreparedTracks } from "./IPreparedTracks";

/**
 * Prepare a read of only the channels at `places` of a prepared clip sequence.
 *
 * Each read returns, in `places` order, a fresh value array of that channel's
 * winning track at a shot time, or `undefined` before its first track. Only
 * the requested channels' tracks are evaluated, each winning clip's time is
 * folded once and each clock they use is searched once per read. Readers of
 * several subjects request the union of their places in one projection. A
 * place outside the sequence's channels throws here.
 *
 * Godot likewise binds each track to its target once, before processing, and
 * then processes only the bound tracks (8bcb798, MIT,
 * `scene/animation/animation_mixer.cpp`, `AnimationMixer::_update_caches`).
 */
export function prepareProjectClipSequence(
  sequence: IPreparedClipSequence,
  places: readonly number[],
): (t: number) => (number[] | undefined)[] {
  const chosen: IPreparedClipSequence["select"][number][] = places.map(
    (place: number): IPreparedClipSequence["select"][number] => {
      const choose: IPreparedClipSequence["select"][number] | undefined =
        sequence.select[place];
      if (choose === undefined)
        throw new Error(
          `clip sequence place ${place} is outside its ${sequence.keys.length} channels`,
        );
      return choose;
    },
  );
  return (t: number): (number[] | undefined)[] => {
    const times: number[] = [];
    const segments: number[][] = [];
    const ordinals: number[] | undefined = sequence.shared ? [] : undefined;
    return chosen.map(
      (choose: IPreparedClipSequence["select"][number]): number[] | undefined => {
        const winner: IClipSequenceCandidate | undefined = choose(t, ordinals);
        if (winner === undefined) return undefined;
        const clip: IPreparedTracks = sequence.clips[winner.clip]!;
        const time: number = (times[winner.clip] ??= clip.normalize(t));
        const { clock, read } = winner.track;
        if (clock < 0) return read(time, 0);
        const found: number[] = (segments[winner.clip] ??= []);
        return read(time, (found[clock] ??= clip.clocks[clock]!(time)));
      },
    );
  };
}
