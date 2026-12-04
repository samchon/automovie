import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

export namespace prepareHumanVoiceStrum {
  /** A strum envelope on the action clock, indexed by its authorship. */
  export interface IHumanVoiceStrum {
    index: number;
    start: number;
    end: number;
  }

  /** The preceding sounding stroke and its optional authored end. */
  export interface IHumanVoiceStrumTail {
    crossing: number;
    envelope: IHumanVoiceStrum | undefined;
  }

  /** Place optional strum envelopes on the same clock as their chord crossings. */
  export function prepare<Instant extends string>(
    props: IAutoMovieMotionHumanHand.IVoice<Instant>,
    clock: IVoiceClock,
  ): ReadonlyMap<number, IHumanVoiceStrum> | undefined {
    const { notes, strums, instrument } = props;
    if (strums === undefined || strums.length === 0) return undefined;
    if (instrument.type !== "fretted" || instrument.sound !== "strum")
      throw badStrum("strums", strums.length, "an authored strum requires a fretted instrument set to strum");
    const beats = new Set(notes.map(({ time }): number => time));
    const windows = new Map<number, IHumanVoiceStrum>();
    for (const [index, strum] of strums.entries()) {
      const beat: number = clock.origin + strum.time;
      const path: string = `strums[${index}]`;
      if (!beats.has(strum.time) || windows.has(beat))
        throw badStrum(`${path}.time`, strum.time, "an envelope must name a chord onset without sharing its beat with another envelope");
      const start: number = clock.origin + strum.start;
      const end: number = clock.origin + strum.end;
      if (!(clock.start < start && start < end && end <= clock.end) || (props.end !== undefined && end === clock.end))
        throw badStrum(path, [strum.start, strum.end], "the strum needs an approach and follow-through inside the hands' movement window");
      windows.set(beat, { index, start, end });
    }
    return windows;
  }

  /** Admit the envelope after crossing times are known, including adjacent default strums. */
  export function checkHumanVoiceStrum(
    envelope: IHumanVoiceStrum | undefined,
    first: number,
    last: number,
    previous: IHumanVoiceStrumTail | undefined,
  ): IHumanVoiceStrumTail {
    if (envelope !== undefined && !(envelope.start < first && last < envelope.end))
      throw badStrum(`strums[${envelope.index}]`, [envelope.start, first, last, envelope.end],
        "the strum must start before its first crossing and finish after its last crossing");
    const authored: IHumanVoiceStrum | undefined = envelope ?? previous?.envelope;
    if (authored !== undefined && previous !== undefined) {
      const next: number = envelope?.start ?? first;
      const end: number = previous.envelope?.end ?? previous.crossing;
      if (next <= end)
        throw badStrum(`strums[${authored.index}]`, [end, next], "the same sounding finger needs time between consecutive strums");
    }
    return { crossing: last, envelope };
  }

  interface IVoiceClock {
    start: number;
    origin: number;
    end: number;
  }

  /** Name the exact authored envelope whose action clock cannot be placed. */
  function badStrum(axis: string, value: number | readonly number[], reason: string): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value,
      reason,
      fix: "place distinct strum boundaries around all its crossings on the passage clock",
    });
  }
}
