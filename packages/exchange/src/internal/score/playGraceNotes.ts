import { finiteNumber } from "../musicxml/finiteNumber";
import type { IScoreDraft } from "./IScoreDraft";
import { listScoreVoices } from "./listScoreVoices";

/**
 * Give each grace note the time that it takes from the note before or after it.
 *
 * What the file states decides: a percentage of the note before or after, or a time of
 * its own. A time of its own would move all that follows, so it is taken from the note
 * after. A grace note without such a statement is played by convention:
 *
 * - One alone and without a slash is a long appoggiatura. It takes half of the note after
 *   it, or two thirds of a dotted one.
 * - One with a slash, or several in a row, are short. Each lasts `SHORT_SECONDS`, in the
 *   time before the beat. Where the voice has none, they start on the beat.
 *
 * Members of a chord share one time.
 *
 * @param notes Notes in score order, moved in place. None is a grace note afterwards.
 * @param ticks Ticks per quarter note.
 * @param pace Seconds that a quarter note lasts at a tick.
 * @param tell Told of each run whose time the file leaves open, at its first note.
 * @reference [MusicXML 4.0, `grace`](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/grace/): the times that a file states
 * @reference C. P. E. Bach, Versuch über die wahre Art das Clavier zu spielen, part 1 (1753), on appoggiaturas: half, and two thirds of a dotted note
 */
export function playGraceNotes(
  notes: readonly IScoreDraft[],
  ticks: number,
  pace: (tick: number) => number,
  tell: (note: IScoreDraft, reason: string) => void,
): void {
  for (const voice of listScoreVoices(notes)) {
    const end = (note: IScoreDraft): number => note.onset + note.duration;
    const written: Map<IScoreDraft, number> = new Map();
    /** The written notes by the tick where they start, and by the one where they end. */
    const [starting, ending]: Map<number, IScoreDraft[]>[] = [
      new Map(),
      new Map(),
    ];
    const runs: Map<number, IScoreDraft[][]> = new Map();
    for (const note of voice) {
      if (note.grace === null) {
        written.set(note, note.onset);
        put(starting!, note.onset, note);
        put(ending!, Math.round(end(note)), note);
        continue;
      }
      const steps: IScoreDraft[][] = runs.get(note.onset) ?? [];
      runs.set(note.onset, steps);
      if (note.chord && steps.length !== 0) steps.at(-1)!.push(note);
      else steps.push([note]);
    }

    for (const [onset, steps] of runs) {
      const after: readonly IScoreDraft[] = starting!.get(onset) ?? [];
      // Written ends are whole ticks, so half a tick tells one from the next.
      const before: readonly IScoreDraft[] = (ending!.get(Math.round(onset)) ?? []).filter(
        (note): boolean => written.get(note)! < onset && Math.abs(end(note) - onset) < 0.5,
      );
      const own: number = longest(after);
      const last: number = longest(before);
      let free: number = last;
      let short: number | undefined;

      const lead: IStep[] = [];
      const follow: IStep[] = [];
      let open: string | null = null;
      for (const step of steps) {
        const stated: Readonly<Record<string, string>> = step[0]!.grace!;
        const amount = (name: string): number | null =>
          finiteNumber(stated[name] ?? "");
        const previous: number | null = amount("steal-time-previous");
        const following: number | null = amount("steal-time-following");
        const made: number | null = amount("make-time");
        if (previous !== null && last > 0)
          lead.push({ notes: step, length: (last * previous) / 100 });
        else if (following !== null && own > 0)
          follow.push({ notes: step, length: (own * following) / 100 });
        else if (made !== null) {
          follow.push({ notes: step, length: made });
          open =
            "a grace note with a time of its own would move all that follows; it takes that time from the note after it";
        } else if (steps.length === 1 && stated.slash !== "yes" && own > 0) {
          let ratio: number = own / ticks / 3;
          while (ratio > 1) ratio /= 2;
          while (ratio > 0 && ratio < 1) ratio *= 2;
          const dotted: boolean = ratio === 1;
          follow.push({ notes: step, length: own * (dotted ? 2 / 3 : 1 / 2) });
          open =
            `the file states no time for a grace note; it takes ${dotted ? "two thirds" : "half"} of the note after it`;
        } else {
          if (short === undefined) {
            if (before.length === 0) {
              let sounding: number = 0;
              for (const [note, start] of written)
                if (start < onset) sounding = Math.max(sounding, end(note));
              free = Math.max(0, onset - sounding);
            }
            // Half of a sounding note stays with it. A rest can be filled whole.
            const room: number = free > 0
              ? before.length === 0 ? free : free / 2
              : own === 0 ? Infinity : own / 2;
            short = Math.min(
              (SHORT_SECONDS / pace(onset)) * ticks,
              room / steps.length,
            );
          }
          const early: boolean = free > 0;
          (early ? lead : follow).push({ notes: step, length: short });
          open =
            `the file states no time for a grace note; it is played short, ${early ? "before" : "on"} the beat`;
        }
      }
      if (open !== null) tell(steps[0]![0]!, open);

      const lent: number = lay(lead, free, (length): number => onset - length);
      for (const note of before)
        note.duration = Math.max(0, onset - lent - note.onset);
      const taken: number = lay(
        follow,
        own === 0 ? Infinity : own,
        (): number => onset,
      );
      for (const note of after) {
        note.duration = Math.max(0, note.duration - taken);
        note.onset += taken;
      }
    }
  }
}

/** Notes of one moment and the ticks that they take. */
interface IStep {
  notes: readonly IScoreDraft[];
  length: number;
}

/**
 * Seconds of a short grace note.
 *
 * Pianists played short grace notes of 30 to 160 ms. This is the geometric mean of both.
 *
 * @reference [Timmers, Ashley, Desain, Honing and Windsor](https://www.mcg.uva.nl/mcg-2023/papers/mmm-34/mmm-34.html), Timing of ornaments in the theme from Beethoven's Paisiello Variations (2002): the range
 */
const SHORT_SECONDS: number = 0.07;

/**
 * Lay steps end to end and return their whole length. They shrink together where they
 * would take more than there is.
 */
function lay(
  steps: readonly IStep[],
  available: number,
  from: (length: number) => number,
): number {
  const wanted: number = steps.reduce(
    (sum, { length }): number => sum + Math.max(0, length),
    0,
  );
  const whole: number = Math.min(wanted, available);
  let cursor: number = from(whole);
  for (const { notes, length } of steps) {
    const share: number = wanted === 0
      ? 0
      : (Math.max(0, length) * whole) / wanted;
    for (const note of notes) {
      note.onset = cursor;
      note.duration = share;
      note.grace = null;
    }
    cursor += share;
  }
  return whole;
}

function put(
  places: Map<number, IScoreDraft[]>,
  tick: number,
  note: IScoreDraft,
): void {
  const notes: IScoreDraft[] | undefined = places.get(tick);
  if (notes === undefined) places.set(tick, [note]);
  else notes.push(note);
}

function longest(notes: readonly IScoreDraft[]): number {
  return Math.max(0, ...notes.map(({ duration }): number => duration));
}
