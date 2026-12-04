import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesBeats,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { readHumanBeatTimes } from "./readHumanBeatTimes";

/**
 * Prepare beat, bar and accent times from a tempo or cue track.
 *
 * At a fixed tempo, beat `k` from zero falls at `offset + k * (60 / bpm)`.
 * A cue source reads the first `count` matching events in track order and
 * subtracts the action's film offset. Cues up to 1 ns before the start are
 * placed at zero. `exact` (default) retains these times. `regularized`
 * spaces beats evenly between the first and last selected cues.
 * The first beat opens a bar. Accent positions are one-based within a bar.
 *
 * Use each span as a phase length. To sample its phase, call
 * `prepareProgress` with `from` and `to` set to its two beat times and
 * `shape: "linear"`.
 *
 * Modeled on Tone.js `b48d299`, `Tone/core/clock/Transport.ts`.
 *
 * @param context The action's film offset and cue-track reader.
 * @param props The source, meter, accents and count.
 * @returns Beat, bar and accent times in action seconds, and consecutive spans.
 * @throws {AutoMovieMotionHumanRefusal} `parameter` for a nonpositive tempo,
 *   an invalid count, meter or accent, or a nonpositive beat interval.
 *   A cue source refuses with `participant` for a missing track or no
 *   matching cues from the start, and `parameter` for too few matches.
 */
export function prepareHumanBeatClock(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPhases.IBeats,
): IAutoMovieMotionHumanPhasesBeats {
  const meter: number = props.meter ?? 4;
  const accents: readonly number[] = props.accents ?? [1];
  for (const [axis, value] of [
    ["count", props.count],
    ["meter", meter],
  ] as const)
    if (!(Number.isInteger(value) && value >= 1))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis,
        value,
        feasible: {
          kind: "range",
          minimum: 1,
          maximum: null,
          unit: "beats",
          whole: true,
        },
        reason: `the clock reads ${value} as its ${axis}, which is no whole number of beats`,
        fix: `give a whole ${axis} of at least 1`,
      });
  accents.forEach((accent: number, i: number): void => {
    if (!(Number.isInteger(accent) && accent >= 1 && accent <= meter))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `accents[${i}]`,
        value: accent,
        feasible: { kind: "range", minimum: 1, maximum: meter, unit: "beats" },
        reason: `beat ${accent} is no beat of a ${meter}-beat bar`,
        fix: "accent a beat of the bar, counted from 1",
      });
  });
  const { source, count } = props;
  const beats: readonly number[] = readHumanBeatTimes(context, source, count);
  const bars: number[] = [];
  const accented: number[] = [];
  const spans: number[] = [];
  for (const [k, time] of beats.entries()) {
    const position: number = k % meter;
    if (position === 0) bars.push(time);
    if (accents.includes(position + 1)) accented.push(time);
    if (k === 0) continue;
    const previous: number = beats[k - 1]!;
    const span: number = time - previous;
    if (!(span > 0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "beat interval",
        value: span,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "s",
        },
        reason: `beat ${k + 1} at ${time} s must follow beat ${k} at ${previous} s`,
        fix:
          source.type === "tempo"
            ? "choose a tempo and offset that put each beat at a later second"
            : "give the cue track a later instant for each successive beat",
      });
    spans.push(span);
  }
  return { beats, bars, accents: accented, spans };
}
