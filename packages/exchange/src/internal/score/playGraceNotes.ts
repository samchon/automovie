import { finiteNumber } from "../musicxml/finiteNumber";
import type { IGraceTimingDecision } from "./IGraceTimingDecision";
import type { IGraceTimingPolicy } from "./IGraceTimingPolicy";
import type { IScoreDraft } from "./IScoreDraft";
import { listScoreVoices } from "./listScoreVoices";

/**
 * Resolve each grace note's tick interval from explicit format attributes or a
 * caller-supplied performance timing policy.
 *
 * Exchange never invents unstated performance conventions: `steal-time-previous`,
 * `steal-time-following` and `make-time` are applied literally from the file.
 * When a grace note states none of them, `policy` decides its timing if supplied;
 * otherwise the unstated grace note is omitted while preserving surrounding notes
 * and reporting an ordered `graceNote` diagnostic.
 *
 * Members of a chord share one step.
 *
 * @param notes Notes in score order.
 * @param ticks Ticks per quarter note.
 * @param pace Seconds that a quarter note lasts at a tick, or `null` when absent.
 * @param tell Told of each run whose timing is omitted or resolved by policy.
 * @param policy Optional caller-supplied policy for unstated grace timing.
 * @returns Surviving notes with resolved grace notes cleared of `grace`.
 * @reference [MusicXML 4.0, `grace`](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/grace/): explicit `steal-time-previous`, `steal-time-following` and `make-time` attributes
 */
export function playGraceNotes(
  notes: readonly IScoreDraft[],
  ticks: number,
  pace: (tick: number) => number | null,
  tell: (note: IScoreDraft, reason: string) => void,
  policy?: IGraceTimingPolicy,
): IScoreDraft[] {
  const omitted: Set<IScoreDraft> = new Set();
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
      let freeMeasured: boolean = before.length > 0;
      let paceAtOnset: number | null | undefined;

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
        if (previous !== null && previous > 0 && last > 0) {
          lead.push({ notes: step, length: (last * previous) / 100 });
        } else if (following !== null && following > 0 && own > 0) {
          follow.push({ notes: step, length: (own * following) / 100 });
        } else if (made !== null && made > 0) {
          follow.push({ notes: step, length: made });
          open =
            "a grace note with a time of its own would move all that follows; it takes that time from the note after it";
        } else if (policy !== undefined) {
          if (!freeMeasured) {
            let sounding: number = 0;
            for (const [note, start] of written)
              if (start < onset) sounding = Math.max(sounding, end(note));
            free = Math.max(0, onset - sounding);
            freeMeasured = true;
          }
          if (paceAtOnset === undefined) paceAtOnset = pace(onset);
          const decision: IGraceTimingDecision | null = policy({
            ticks,
            onset,
            runLength: steps.length,
            slashed: stated.slash === "yes",
            previousDuration: last,
            followingDuration: own,
            freeBefore: free,
            hasPreviousAtOnset: before.length > 0,
            secondsPerQuarter: paceAtOnset,
          });
          if (
            decision !== null &&
            decision.duration > 0 &&
            decision.duration < Infinity
          ) {
            (decision.placement === "before" ? lead : follow).push({
              notes: step,
              length: decision.duration,
            });
            if (decision.reason !== undefined) open = decision.reason;
          } else {
            for (const member of step) omitted.add(member);
            open =
              "the file states no time for a grace note and the caller policy left it unresolved; it was left out";
          }
        } else {
          for (const member of step) omitted.add(member);
          open =
            "the file states no time for a grace note; supply a performance timing policy to realize it; it was left out";
        }
      }
      if (open !== null) tell(steps[0]![0]!, open);

      if (lead.length > 0) {
        const lent: number = lay(lead, free, (length): number => onset - length);
        for (const note of before)
          note.duration = Math.max(0, onset - lent - note.onset);
      }
      if (follow.length > 0) {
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
  return omitted.size === 0
    ? [...notes]
    : notes.filter((note: IScoreDraft): boolean => !omitted.has(note));
}

/** Notes of one moment and the ticks that they take. */
interface IStep {
  notes: readonly IScoreDraft[];
  length: number;
}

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
