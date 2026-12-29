import type {
  IAutoMovieDecodedScore,
  IAutoMovieScore,
} from "@automovie/interface";

import type { IGraceTimingPolicy } from "./IGraceTimingPolicy";
import type { IScoreDraft } from "./IScoreDraft";
import { playGraceNotes } from "./playGraceNotes";
import { playOrnaments } from "./playOrnaments";
import { prepareScoreTempoMap } from "./prepareScoreTempoMap";

/**
 * Lay the written notes of a score out with their format-stated grace notes,
 * caller-resolved grace notes and ornaments.
 *
 * A score without either comes back as it is. Otherwise a quarter note is divided into at
 * least `FINEST` parts, and each new place goes to the nearest of them. Missing tempos
 * stay `null` rather than guessing a default pace.
 *
 * @param unsupported Told what the file leaves open, at the tick of the written note.
 * @param graceTiming Optional caller-supplied policy for unstated grace timing.
 * @returns The notes in ticks of the score, which are whole ticks once multiplied by `scale`.
 */
export function playScoreNotes(
  { clock, notes, tempos }: IAutoMovieScore,
  unsupported: IAutoMovieDecodedScore.IUnsupported[],
  graceTiming?: IGraceTimingPolicy,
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
  const nearest = (tick: number): number => {
    const whole: number = Math.trunc(tick);
    return whole + Math.round((tick - whole) * scale) / scale;
  };
  const drafts: IScoreDraft[] = notes.map((note): IScoreDraft => ({ ...note }));
  const { at, seconds } = prepareScoreTempoMap(ticks, tempos);
  const fitsEnd = (endTick: number): boolean => {
    // Ensure terminal grace end ticks remain finite after grid scaling and tempo conversion.
    if (endTick < Infinity && endTick * scale < Infinity) {
      const endSec: number | null = seconds(endTick);
      return endSec === null || endSec < Infinity;
    }
    return false;
  };
  const placed: IScoreDraft[] = playGraceNotes(
    drafts,
    ticks,
    (tick): number | null => at(tick)?.secondsPerQuarter ?? null,
    tell("graceNote"),
    graceTiming,
    fitsEnd,
  );
  return {
    scale,
    notes: playOrnaments(placed, ticks, tell("ornament"))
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
