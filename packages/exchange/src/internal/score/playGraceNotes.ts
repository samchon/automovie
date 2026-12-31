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
 * Explicit attributes whose requested host note is absent or whose value is invalid
 * are refused without invoking `policy`. Only grace steps with no explicit timing
 * attribute consult `policy` (if supplied); otherwise they are omitted while
 * preserving surrounding notes. Every diagnostic is emitted in the input's exact
 * source order, even across interleaved voices at the same tick.
 *
 * Members of a chord share one step.
 *
 * @param notes Notes in score order.
 * @param ticks Ticks per quarter note.
 * @param pace Seconds that a quarter note lasts at a tick, or `null` when absent.
 * @param tell Told in source order for each grace step whose timing is refused,
 *   omitted, adapted or resolved with a diagnostic, at the note's written onset.
 * @param policy Optional caller-supplied policy for unstated grace timing.
 * @param fitsEnd Optional predicate validating that a terminal grace end tick
 *   (when no following host note bounds it) remains finite after downstream
 *   grid scaling and tempo conversion.
 * @returns Surviving notes with resolved grace notes cleared of `grace`.
 * @reference [MusicXML 4.0, `grace`](https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/grace/): explicit `steal-time-previous`, `steal-time-following` and `make-time` attributes
 */
export function playGraceNotes(
  notes: readonly IScoreDraft[],
  ticks: number,
  pace: (tick: number) => number | null,
  tell: (note: IScoreDraft, reason: string) => void,
  policy?: IGraceTimingPolicy,
  fitsEnd: (endTick: number) => boolean = (endTick: number): boolean =>
    endTick < Infinity,
): IScoreDraft[] {
  const sourceOrder: Map<IScoreDraft, number> = new Map();
  for (let i: number = 0; i < notes.length; ++i)
    sourceOrder.set(notes[i]!, i);

  const omitted: Set<IScoreDraft> = new Set();
  const reports: IGraceReport[] = [];
  function record(
    note: IScoreDraft,
    writtenOnset: number,
    reason: string,
  ): void {
    reports.push({
      order: sourceOrder.get(note) ?? 0,
      snapshot: { ...note, onset: writtenOnset },
      reason,
    });
  }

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

    // Ends of the written notes in the order of their written starts, as a tree
    // of maxima, so a note whose time is taken updates one path and not every
    // later maximum.
    let sorted: { readonly start: number; readonly note: IScoreDraft }[] | undefined;
    let ends: Float64Array | undefined;
    let places: Map<IScoreDraft, number> | undefined;
    const raise = (place: number, value: number): void => {
      let node: number = sorted!.length + place;
      ends![node] = value;
      for (node >>= 1; node > 0; node >>= 1)
        ends![node] = Math.max(ends![2 * node]!, ends![2 * node + 1]!);
    };
    const moved = (note: IScoreDraft): void => {
      const place: number | undefined = places?.get(note);
      if (place !== undefined) raise(place, end(note));
    };
    const soundingBefore = (onset: number): number => {
      if (sorted === undefined) {
        sorted = Array.from(written, ([note, start]) => ({ start, note })).sort(
          (a, b) => a.start - b.start,
        );
        ends = new Float64Array(2 * sorted.length);
        places = new Map();
        for (let i: number = 0; i < sorted.length; ++i) {
          places.set(sorted[i]!.note, i);
          ends[sorted.length + i] = end(sorted[i]!.note);
        }
        for (let node: number = sorted.length - 1; node > 0; --node)
          ends[node] = Math.max(ends[2 * node]!, ends[2 * node + 1]!);
      }
      let lo: number = 0;
      let hi: number = sorted.length;
      while (lo < hi) {
        const mid: number = (lo + hi) >>> 1;
        if (sorted[mid]!.start < onset) lo = mid + 1;
        else hi = mid;
      }
      // The maximum of the first `lo` ends.
      let maximum: number = 0;
      for (
        let left: number = sorted.length, right: number = sorted.length + lo;
        left < right;
        left >>= 1, right >>= 1
      ) {
        if (left & 1) maximum = Math.max(maximum, ends![left++]!);
        if (right & 1) maximum = Math.max(maximum, ends![--right]!);
      }
      return maximum;
    };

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
      for (const step of steps) {
        const first: IScoreDraft = step[0]!;
        const stated: Readonly<Record<string, string>> = first.grace!;
        const rawPrevious: string | undefined = stated["steal-time-previous"];
        const rawFollowing: string | undefined = stated["steal-time-following"];
        const rawMade: string | undefined = stated["make-time"];
        const hasExplicitIntent: boolean =
          rawPrevious !== undefined ||
          rawFollowing !== undefined ||
          rawMade !== undefined;

        if (hasExplicitIntent) {
          if (rawPrevious !== undefined) {
            const previous: number | null = finiteNumber(rawPrevious);
            if (previous !== null && previous > 0) {
              if (last > 0) {
                const length: number = (last / 100) * previous;
                // Guard product overflow on extreme percentages.
                if (length > 0 && length < Infinity) {
                  lead.push({ notes: step, length });
                } else {
                  for (const member of step) omitted.add(member);
                  record(
                    first,
                    onset,
                    "steal-time-previous exceeds finite tick duration; the grace note was left out",
                  );
                }
              } else {
                for (const member of step) omitted.add(member);
                record(
                  first,
                  onset,
                  "steal-time-previous requested time from a preceding note, but none ends at this onset; the grace note was left out",
                );
              }
            } else {
              for (const member of step) omitted.add(member);
              record(
                first,
                onset,
                "steal-time-previous must be a positive finite number; the grace note was left out",
              );
            }
          } else if (rawFollowing !== undefined) {
            const following: number | null = finiteNumber(rawFollowing);
            if (following !== null && following > 0) {
              if (own > 0) {
                const length: number = (own / 100) * following;
                // Guard product overflow on extreme percentages.
                if (length > 0 && length < Infinity) {
                  follow.push({ notes: step, length });
                } else {
                  for (const member of step) omitted.add(member);
                  record(
                    first,
                    onset,
                    "steal-time-following exceeds finite tick duration; the grace note was left out",
                  );
                }
              } else {
                for (const member of step) omitted.add(member);
                record(
                  first,
                  onset,
                  "steal-time-following requested time from a following note, but none starts at this onset; the grace note was left out",
                );
              }
            } else {
              for (const member of step) omitted.add(member);
              record(
                first,
                onset,
                "steal-time-following must be a positive finite number; the grace note was left out",
              );
            }
          } else {
            const made: number | null = finiteNumber(rawMade ?? "");
            if (made !== null && made > 0) {
              follow.push({
                notes: step,
                length: made,
                diagnostic:
                  "a grace note with a time of its own would move all that follows; it takes that time from the note after it",
              });
            } else {
              for (const member of step) omitted.add(member);
              record(
                first,
                onset,
                "make-time must be a positive finite number; the grace note was left out",
              );
            }
          }
          continue;
        }

        if (policy !== undefined) {
          if (!freeMeasured) {
            const sounding: number = soundingBefore(onset);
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
            const target: IStep[] = decision.placement === "before" ? lead : follow;
            target.push({
              notes: step,
              length: decision.duration,
              ...(decision.reason === undefined
                ? {}
                : { diagnostic: decision.reason }),
            });
          } else {
            for (const member of step) omitted.add(member);
            record(
              first,
              onset,
              "the file states no time for a grace note and the caller policy left it unresolved; it was left out",
            );
          }
        } else {
          for (const member of step) omitted.add(member);
          record(
            first,
            onset,
            "the file states no time for a grace note; supply a performance timing policy to realize it; it was left out",
          );
        }
      }

      if (lead.length > 0) {
        const lent: number = lay(lead, free, (length): number => onset - length);
        for (const step of lead)
          if (step.diagnostic !== undefined)
            record(step.notes[0]!, onset, step.diagnostic);
        for (const note of before) {
          note.duration = Math.max(0, onset - lent - note.onset);
          moved(note);
        }
      }
      if (follow.length > 0) {
        if (own > 0) {
          const taken: number = lay(follow, own, (): number => onset);
          for (const step of follow)
            if (step.diagnostic !== undefined)
              record(step.notes[0]!, onset, step.diagnostic);
          for (const note of after) {
            note.duration = Math.max(0, note.duration - taken);
            note.onset += taken;
            moved(note);
          }
        } else {
          // Without a following host note, place each representable step sequentially
          // and refuse any step whose end tick would overflow finite scaled/seconds arithmetic.
          let cursor: number = onset;
          for (const step of follow) {
            const next: number = cursor + step.length;
            if (next < Infinity && fitsEnd(next)) {
              for (const note of step.notes) {
                note.onset = cursor;
                note.duration = step.length;
                note.grace = null;
              }
              cursor = next;
              if (step.diagnostic !== undefined)
                record(step.notes[0]!, onset, step.diagnostic);
            } else {
              for (const member of step.notes) omitted.add(member);
              record(
                step.notes[0]!,
                onset,
                "grace note duration exceeds representable tick range without a following note; it was left out",
              );
            }
          }
        }
      }
    }
  }

  reports.sort((a: IGraceReport, b: IGraceReport): number => a.order - b.order);
  for (const report of reports) tell(report.snapshot, report.reason);

  return omitted.size === 0
    ? [...notes]
    : notes.filter((note: IScoreDraft): boolean => !omitted.has(note));
}

/** One diagnostic tagged with the source index of its triggering note. */
interface IGraceReport {
  readonly order: number;
  readonly snapshot: IScoreDraft;
  readonly reason: string;
}

/** Notes of one moment, the ticks they request, and any deferred step diagnostic. */
interface IStep {
  readonly notes: readonly IScoreDraft[];
  readonly length: number;
  readonly diagnostic?: string;
}

/**
 * Lay steps end to end within a finite `available` span and return their whole length.
 * Normalizes by the largest step so finite large durations (up to `Number.MAX_VALUE`)
 * never overflow `length * whole / wanted` or the total sum `wanted`.
 */
function lay(
  steps: readonly IStep[],
  available: number,
  from: (length: number) => number,
): number {
  let maxLength: number = 0;
  for (const { length } of steps) {
    const positive: number = Math.max(0, length);
    if (positive > maxLength) maxLength = positive;
  }
  if (maxLength === 0) {
    const origin: number = from(0);
    for (const { notes } of steps)
      for (const note of notes) {
        note.onset = origin;
        note.duration = 0;
        note.grace = null;
      }
    return 0;
  }

  let normalizedSum: number = 0;
  const weights: number[] = new Array<number>(steps.length);
  for (let i: number = 0; i < steps.length; ++i) {
    const weight: number = Math.max(0, steps[i]!.length) / maxLength;
    weights[i] = weight;
    normalizedSum += weight;
  }
  const wanted: number = normalizedSum * maxLength;
  const fitsUnscaled: boolean = wanted < Infinity && wanted <= available;
  const whole: number = fitsUnscaled ? wanted : available;
  let cursor: number = from(whole);
  for (let i: number = 0; i < steps.length; ++i) {
    const { notes, length }: IStep = steps[i]!;
    const share: number = fitsUnscaled
      ? Math.max(0, length)
      : whole * (weights[i]! / normalizedSum);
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
