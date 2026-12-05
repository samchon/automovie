import { AutoMovieEngineKeyframeSearch } from "../../../math/AutoMovieEngineKeyframeSearch";

/** Bind independent candidates to shared shot-time searches. */
export function prepareClipSequenceSelections<Candidate extends ITimedCandidate>(
  candidates: Candidate[][],
): IClipSequenceSelections<Candidate> {
  let clocks: Map<number, Map<number, StartFamily<Candidate>>> | undefined;
  let shared: number = 0;
  const select: readonly IClipSequenceSelection<Candidate>[] = candidates.map(
    (ordered: Candidate[]): IClipSequenceSelection<Candidate> => {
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

      const owner: IStartSchedule<Candidate> = bindSchedule(ordered);
      return (t, ordinals): Candidate | undefined =>
        ordered[owner.next(t, ordinals) - 1];
    },
  );
  clocks = undefined;
  return { select, shared: shared !== 0 };

  function bindSchedule(ordered: readonly Candidate[]): IStartSchedule<Candidate> {
    const lengths: Map<number, Map<number, StartFamily<Candidate>>> =
      (clocks ??= new Map());
    let starts: Map<number, StartFamily<Candidate>> | undefined =
      lengths.get(ordered.length);
    if (starts === undefined) {
      starts = new Map();
      lengths.set(ordered.length, starts);
    }
    let start: number = ordered[0]!.track.start;
    let family: StartFamily<Candidate> | undefined = starts.get(start);
    while (family !== undefined && "choices" in family) {
      starts = family.choices;
      start = ordered[family.index]!.track.start;
      family = starts.get(start);
    }
    if (family === undefined) {
      const schedule: IStartSchedule<Candidate> = prepareStartSchedule(ordered);
      starts.set(start, schedule);
      return schedule;
    }
    for (let i: number = 1; i < ordered.length; ++i) {
      const previous: number = family.ordered[i]!.track.start;
      const current: number = ordered[i]!.track.start;
      if (previous === current || Object.is(previous, current)) continue;

      // A differing key separates the schedules. Later schedules with a new
      // value at that key can bind without walking another schedule.
      const schedule: IStartSchedule<Candidate> = prepareStartSchedule(ordered);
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

  function share(schedule: IStartSchedule<Candidate>): IStartSchedule<Candidate> {
    if (!schedule.shared) {
      // AnimationAction evaluates its start before sampling all its tracks
      // (Three.js 7817146e973c, MIT, src/animation/AnimationAction.js).
      const position: number = shared++;
      const next: IStartSchedule<Candidate>["next"] = schedule.next;
      schedule.next = (t, ordinals): number =>
        (ordinals![position] ??= next(t, undefined));
      schedule.shared = true;
    }
    return schedule;
  }
}

function prepareStartSchedule<Candidate extends ITimedCandidate>(
  ordered: readonly Candidate[],
): IStartSchedule<Candidate> {
  return {
    ordered,
    next: AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      ordered.length,
      (i: number): number => ordered[i]!.track.start,
    ),
    shared: false,
  };
}

interface ITimedCandidate {
  readonly clip: number;
  readonly track: { readonly start: number };
}

interface IStartSchedule<Candidate extends ITimedCandidate> {
  readonly ordered: readonly Candidate[];
  next: (t: number, ordinals: number[] | undefined) => number;
  shared: boolean;
}

type StartFamily<Candidate extends ITimedCandidate> =
  | IStartSchedule<Candidate>
  | {
      readonly index: number;
      readonly choices: Map<number, StartFamily<Candidate>>;
    };

type IClipSequenceSelection<Candidate> = (
  t: number,
  ordinals: number[] | undefined,
) => Candidate | undefined;

interface IClipSequenceSelections<Candidate> {
  readonly select: readonly IClipSequenceSelection<Candidate>[];
  readonly shared: boolean;
}
