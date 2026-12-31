import type { ClipSequenceSelection } from "./ClipSequenceSelection";
import type { IClipSequenceSelections } from "./IClipSequenceSelections";
import type { IClipStartFamily } from "./IClipStartFamily";
import type { IClipStartSchedule } from "./IClipStartSchedule";
import type { ITimedClipCandidate } from "./ITimedClipCandidate";
import { prepareClipStartSchedule } from "./prepareClipStartSchedule";

/**
 * Bind independent candidates to shared shot-time searches.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the start of an action
 * read before its tracks
 */
export function prepareClipSequenceSelections<Candidate extends ITimedClipCandidate>(
  candidates: Candidate[][],
): IClipSequenceSelections<Candidate> {
  let clocks: Map<number, Map<number, IClipStartFamily<Candidate>>> | undefined;
  let shared: number = 0;
  const select: readonly ClipSequenceSelection<Candidate>[] = candidates.map(
    (ordered: Candidate[]): ClipSequenceSelection<Candidate> => {
      ordered.sort(
        (left: Candidate, right: Candidate): number =>
          left.track.start - right.track.start || left.clip - right.clip,
      );
      if (ordered.length === 0) return (): undefined => undefined;
      if (ordered.length === 1) {
        const candidate: Candidate = ordered[0]!;
        const start: number = candidate.track.start;
        return (t: number): Candidate | undefined =>
          start <= t ? candidate : undefined;
      }

      const owner: IClipStartSchedule<Candidate> = bindSchedule(ordered);
      return (t, ordinals): Candidate | undefined =>
        ordered[owner.next(t, ordinals) - 1];
    },
  );
  clocks = undefined;
  return { select, shared: shared !== 0 };

  function bindSchedule(
    ordered: readonly Candidate[],
  ): IClipStartSchedule<Candidate> {
    clocks ??= new Map();
    const lengths: Map<number, Map<number, IClipStartFamily<Candidate>>> = clocks;

    let starts: Map<number, IClipStartFamily<Candidate>> | undefined =
      lengths.get(ordered.length);
    if (starts === undefined) {
      starts = new Map();
      lengths.set(ordered.length, starts);
    }
    let start: number = ordered[0]!.track.start;
    let family: IClipStartFamily<Candidate> | undefined = starts.get(start);
    while (family !== undefined && "choices" in family) {
      starts = family.choices;
      start = ordered[family.index]!.track.start;
      family = starts.get(start);
    }
    if (family === undefined) {
      const schedule: IClipStartSchedule<Candidate> = prepareClipStartSchedule(
        ordered,
      );
      starts.set(start, schedule);
      return schedule;
    }
    for (let i: number = 1; i < ordered.length; ++i) {
      const previous: number = family.ordered[i]!.track.start;
      const current: number = ordered[i]!.track.start;
      if (previous === current || Object.is(previous, current)) continue;

      // A differing key separates the schedules. Later schedules with a new
      // value at that key can bind without walking another schedule.
      const schedule: IClipStartSchedule<Candidate> = prepareClipStartSchedule(
        ordered,
      );
      starts.set(start, {
        index: i,
        choices: new Map([
          [previous, family],
          [current, schedule],
        ]),
      });
      return schedule;
    }
    return share(family);
  }

  function share(
    schedule: IClipStartSchedule<Candidate>,
  ): IClipStartSchedule<Candidate> {
    if (!schedule.shared) {
      // AnimationAction evaluates its start before sampling all its tracks
      // (Three.js 7817146e973c, MIT, src/animation/AnimationAction.js).
      const position: number = shared++;
      const next: IClipStartSchedule<Candidate>["next"] = schedule.next;
      schedule.next = (t, ordinals): number =>
        (ordinals![position] ??= next(t, undefined));
      schedule.shared = true;
    }
    return schedule;
  }
}
