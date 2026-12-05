import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import type { IVoiceClock as IPrepareHumanVoiceStrumVoiceClock } from "./IVoiceClock";
import type { IHumanVoiceStrum as IPrepareHumanVoiceStrumHumanVoiceStrum } from "./IHumanVoiceStrum";
import { badStrum as prepareHumanVoiceStrumBadStrum } from "./badStrum";

/** Place optional strum envelopes on the same clock as their chord crossings. */
export function prepare<Instant extends string>(
  props: IAutoMovieMotionHumanHand.IVoice<Instant>,
  clock: IPrepareHumanVoiceStrumVoiceClock,
): ReadonlyMap<number, IPrepareHumanVoiceStrumHumanVoiceStrum> | undefined {
  const { notes, strums, instrument } = props;
  if (strums === undefined || strums.length === 0) return undefined;
  if (instrument.type !== "fretted" || instrument.sound !== "strum")
    throw prepareHumanVoiceStrumBadStrum("strums", strums.length, "an authored strum requires a fretted instrument set to strum");
  const beats = new Set(notes.map(({ time }): number => time));
  const windows = new Map<number, IPrepareHumanVoiceStrumHumanVoiceStrum>();
  for (const [index, strum] of strums.entries()) {
    const beat: number = clock.origin + strum.time;
    const path: string = `strums[${index}]`;
    if (!beats.has(strum.time) || windows.has(beat))
      throw prepareHumanVoiceStrumBadStrum(`${path}.time`, strum.time, "an envelope must name a chord onset without sharing its beat with another envelope");
    const start: number = clock.origin + strum.start;
    const end: number = clock.origin + strum.end;
    if (!(clock.start < start && start < end && end <= clock.end) || (props.end !== undefined && end === clock.end))
      throw prepareHumanVoiceStrumBadStrum(path, [strum.start, strum.end], "the strum needs an approach and follow-through inside the hands' movement window");
    windows.set(beat, { index, start, end });
  }
  return windows;
}
