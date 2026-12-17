import type {
  IAutoMovieMotionHumanPulses,
  IAutoMovieRandom,
} from "@automovie/interface";

import type { IAffectKey } from "./IAffectKey";

type Beat = IAutoMovieMotionHumanPulses.IBeatKey;

/**
 * Key a repeated beat over a display. Only whole beats play, so the display
 * ends at rest.
 *
 * @param train The beat and how it repeats.
 * @param length The display's length, seconds.
 * @param amplitude The display's scale, which can bring the beats closer.
 * @param random The draws of the irregular intervals.
 * @returns The keys, seconds into the display, in time order.
 */
export function repeatAffectBeat(
  train: IAutoMovieMotionHumanPulses.ITrain,
  length: number,
  amplitude: number,
  random: IAutoMovieRandom,
): readonly IAffectKey[] {
  const {
    beat,
    sizes,
    envelope,
    quickens,
    spread = 0,
    first = 0,
  }: IAutoMovieMotionHumanPulses.ITrain = train;
  const last: Beat | undefined = beat.at(-1);
  if (last === undefined) return [];
  const interval: number =
    quickens === undefined
      ? train.interval
      : train.interval /
        Math.min(Math.max(amplitude, quickens.minimum), quickens.maximum);
  const span: number = last.value === 0 ? last.seconds : interval;
  const keys: IAffectKey[] = [];
  let start: number = first * interval;
  for (let i: number = 0; fits(i, start); ++i) {
    const gap: number =
      interval * (1 + spread * (2 * random.float(i) - 1));
    const next: number = start + gap;
    const follows: boolean = fits(i + 1, next);
    const limit: number = follows ? Math.min(gap, span) : span;
    for (const { seconds, value } of beat) {
      const time: number = start + seconds;
      // A beat that cut the last one short starts at the key that cut it.
      if (seconds < limit && (keys.length === 0 || time > keys.at(-1)![0]))
        keys.push([time, value * size(i, time)]);
    }
    if (!follows) keys.push([start + span, 0]);
    else if (gap < span)
      keys.push([next, between(beat, gap) * size(i, next)]);
    else if (last.value === 0) keys.push([start + span, 0]);
    start = next;
  }
  // A beat that opens away from rest is reached from there.
  return keys.length !== 0 && keys[0]![0] > 0 && keys[0]![1] !== 0
    ? [[0, 0], ...keys]
    : keys;

  /** Whether a beat that starts at a second is one of the train and ends in it. */
  function fits(i: number, at: number): boolean {
    return at + span <= length && (sizes === undefined || i < sizes.length);
  }

  /** The factor of a beat's value at a second. */
  function size(i: number, time: number): number {
    return (
      (sizes?.[i] ?? 1) *
      (envelope === undefined
        ? 1
        : Math.min(
            1,
            time / (envelope.rise * length),
            (length - time) / (envelope.fall * length),
          ))
    );
  }
}

/** The value between two keys of a beat that the next one cuts. */
function between(beat: readonly Beat[], seconds: number): number {
  const after: number = beat.findIndex(
    (key: Beat): boolean => key.seconds >= seconds,
  );
  const to: Beat = beat[after]!;
  const from: Beat = beat[after - 1] ?? to;
  return to.seconds === from.seconds
    ? to.value
    : from.value +
        ((to.value - from.value) * (seconds - from.seconds)) /
          (to.seconds - from.seconds);
}
