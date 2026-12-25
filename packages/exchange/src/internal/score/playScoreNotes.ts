import type {
  IAutoMovieDecodedScore,
  IAutoMovieScore,
} from "@automovie/interface";

import type { IScoreDraft } from "./IScoreDraft";
import { playGraceNotes } from "./playGraceNotes";
import { playOrnaments } from "./playOrnaments";
import { prepareScoreTempoMap } from "./prepareScoreTempoMap";

/**
 * Lay the written notes of a score out as they sound, with their grace notes and ornaments.
 *
 * A score without either comes back as it is. Otherwise a quarter note is divided into at
 * least `FINEST` parts, and each new place goes to the nearest of them. A second takes the
 * default tempo of a MIDI file where the score sets none.
 *
 * @param unsupported Told what the file leaves open, at the tick of the written note.
 * @returns The notes in ticks of the score, which are whole ticks once multiplied by `scale`.
 */
export function playScoreNotes(
  { clock, notes, tempos }: IAutoMovieScore,
  unsupported: IAutoMovieDecodedScore.IUnsupported[],
): { notes: readonly IAutoMovieScore.INote[]; scale: number } {
  if (
    clock.type !== "quarter" ||
    !notes.some(
      ({ grace, cue, marks }): boolean =>
        !cue &&
        (grace !== null ||
          marks.some(({ type }): boolean => type === "ornaments")),
    )
  )
    return { notes, scale: 1 };

  const { ticks }: IAutoMovieScore.IQuarterClock = clock;
  const scale: number = Math.ceil(FINEST / ticks);
  const tell = (kind: "graceNote" | "ornament") =>
    ({ track, onset }: IScoreDraft, reason: string): void => {
      unsupported.push({ kind, track, tick: nearest(onset), reason });
    };
  const nearest = (tick: number): number => Math.round(tick * scale) / scale;
  const drafts: IScoreDraft[] = notes.map((note): IScoreDraft => ({ ...note }));
  playGraceNotes(
    drafts,
    ticks,
    (tick): number =>
      tempos.filter((tempo): boolean => tempo.tick <= tick).at(-1)
        ?.secondsPerQuarter ?? DEFAULT_QUARTER,
    tell("graceNote"),
  );
  const { seconds } = prepareScoreTempoMap(ticks, tempos);
  return {
    scale,
    notes: playOrnaments(drafts, ticks, tell("ornament"))
      .map((note): IAutoMovieScore.INote => {
        const onset: number = nearest(note.onset);
        const end: number = nearest(note.onset + note.duration);
        const start: number | null = seconds(onset);
        return {
          ...note,
          onset,
          duration: end - onset,
          seconds: start === null ? null : { start, end: seconds(end)! },
        };
      })
      .sort(
        (a, b): number =>
          a.onset - b.onset ||
          a.track - b.track ||
          (a.pitch ?? -1) - (b.pitch ?? -1),
      ),
  };
}

/**
 * Parts of a quarter note that place what is played out. At one quarter note per second a
 * part lasts about a millisecond, the time that MIDI takes to send a note.
 */
const FINEST: number = 960;

/**
 * Seconds of a quarter note where a score sets no tempo.
 *
 * @reference Standard MIDI Files 1.0, set tempo: 120 quarter notes per minute without one
 */
const DEFAULT_QUARTER: number = 0.5;
