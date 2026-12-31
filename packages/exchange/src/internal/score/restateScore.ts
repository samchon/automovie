import type {
  IAutoMovieDecodedScore,
  IAutoMovieScore,
} from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import { finiteNumber } from "../musicxml/finiteNumber";
import type { IGraceTimingPolicy } from "./IGraceTimingPolicy";
import type { IKeyedScoreReading } from "./IKeyedScoreReading";
import type { IScoreReading } from "./IScoreReading";
import { playScoreNotes } from "./playScoreNotes";

/**
 * State the keyed part of a score: MIDI keys, one finger from 1 to 5 and ticks per
 * quarter note. Explicit grace timings and ornaments are applied literally; unstated
 * grace notes require a caller-supplied `graceTiming` policy and are otherwise left out
 * with an ordered `unsupported` diagnostic.
 *
 * Ticks that divide a second become ticks of quarter notes that last a second each:
 * with `numerator` ticks in `denominator` seconds, a tick times `denominator` is a whole
 * number of ticks of which `numerator` make a second. A note outside the MIDI keys is
 * left out. Both are told in `findings`.
 */
export function restateScore(
  score: IScoreReading,
  options?: { readonly graceTiming?: IGraceTimingPolicy },
): IKeyedScoreReading {
  const findings: IAutoMovieGltfInspection.IFinding[] = [
    ...(score.findings ?? []),
  ];
  const { clock }: IScoreReading = score;
  const unsupported: IAutoMovieDecodedScore.IUnsupported[] = [
    ...score.unsupported,
  ];
  const played: ReturnType<typeof playScoreNotes> = playScoreNotes(
    score,
    unsupported,
    options?.graceTiming,
  );
  const scale: number = clock.type === "quarter"
    ? played.scale
    : clock.denominator;
  if (clock.type === "second")
    findings.push({
      path: "clock",
      reason:
        "The ticks divide a second by a time code and not a quarter note. The score was restated on quarter notes that last one second each.",
    });
  for (const { tick, numerator, denominator, ambiguous } of score.meters)
    if (ambiguous)
      unsupported.push({
        kind: "meter",
        track: null,
        tick,
        reason: `${numerator}/${denominator} is read as ${numerator} simple beats; say with grouping whether three counts make one`,
      });
  score.played.forEach(({ bar }, index: number): void => {
    const next: number = score.played[index + 1]?.bar ?? score.bars.length;
    if (next === bar + 1) return;
    const { tick, length }: IAutoMovieScore.IBar = score.bars[bar]!;
    unsupported.push({
      kind: "repeat",
      track: 0,
      tick: tick + length,
      reason:
        next === score.bars.length
          ? "the piece ends here when it is played; the notes stand as written"
          : `bar ${next} follows here when it is played; the notes stand as written`,
    });
  });

  const notes: IAutoMovieDecodedScore.INote[] = [];
  for (const note of played.notes) {
    const { track, onset: tick, pitch }: IAutoMovieScore.INote = note;
    const report = (
      kind: IAutoMovieDecodedScore.IUnsupported["kind"],
      reason: string,
    ): void => {
      unsupported.push({ kind, track, tick, reason });
    };
    if (note.cue) {
      report("cueNote", "a cue note is not sounded and is left out");
      continue;
    }
    if (pitch === null) {
      report("unpitchedNote", "an unpitched note has no key and is left out");
      continue;
    }
    if (!Number.isInteger(pitch)) {
      report(
        "microtone",
        `a height of ${pitch} semitones is not a key and is left out`,
      );
      continue;
    }
    if (pitch < 0 || pitch > 127) {
      findings.push({
        path: `part[${track}]`,
        reason: `The note at tick ${tick} has key ${pitch}, outside the MIDI keys 0 to 127. It was left out.`,
      });
      continue;
    }
    if (note.marks.some(({ type }): boolean => type === "fermata"))
      report(
        "fermata",
        "a fermata adds no time; give its pause where the score is placed",
      );
    const fingers: IAutoMovieScore.IMark[] = note.marks
      .filter(({ type }): boolean => type === "technical")
      .flatMap(({ children }): readonly IAutoMovieScore.IMark[] => children)
      .filter(
        ({ type, attributes }): boolean =>
          type === "fingering" && attributes.alternate !== "yes",
      );
    const finger: number = finiteNumber(fingers[0]?.text ?? "") ?? 0;
    const held: boolean =
      fingers.length === 1 &&
      fingers[0]!.attributes.substitution !== "yes" &&
      Number.isInteger(finger) &&
      finger >= 1 &&
      finger <= 5;
    if (fingers.length !== 0 && !held)
      report(
        "fingering",
        `key ${pitch} is fingered "${fingers.map(({ text }): string => text).join(",")}", not one finger from 1 to 5`,
      );
    notes.push({
      track,
      channel: note.channel,
      pitch,
      velocity: note.velocity,
      // Each place is a whole number of the finer ticks up to rounding.
      onset: Math.round(tick * scale),
      duration: Math.round(note.duration * scale),
      voice: note.voice,
      staff: note.staff,
      fingering: held ? finger : null,
      seconds: note.seconds,
    });
  }
  return {
    format: score.format,
    division: clock.type === "quarter" ? clock.ticks * scale : clock.numerator,
    tempos:
      clock.type === "quarter"
        ? score.tempos.map(
            (tempo): IAutoMovieDecodedScore.ITempo => ({
              ...tempo,
              tick: tempo.tick * scale,
            }),
          )
        : [{ tick: 0, secondsPerQuarter: 1, second: 0 }],
    meters: score.meters.map(
      ({ tick, numerator, denominator }): IAutoMovieDecodedScore.IMeter => ({
        tick: tick * scale,
        numerator,
        denominator,
      }),
    ),
    beats: score.beats.map(
      (beat: IAutoMovieDecodedScore.IBeat): IAutoMovieDecodedScore.IBeat => ({
        ...beat,
        tick: beat.tick * scale,
      }),
    ),
    notes,
    unsupported: unsupported
      .map((entry): IAutoMovieDecodedScore.IUnsupported => ({
        ...entry,
        tick: Math.round(entry.tick * scale),
      }))
      .sort(
        (a, b): number =>
          Number(a.track === null) - Number(b.track === null) ||
          a.tick - b.tick,
      ),
    ...(findings.length === 0 ? {} : { findings }),
  };
}
