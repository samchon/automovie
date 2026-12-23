import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";

import type { repeatedExercise } from "./repeatedExercise";

type Phase = IAutoMovieMotionHumanPhases.IPhase<string>;

/**
 * Lay a set's repetitions end to end with every repetition's instants under their own names.
 *
 * The way that lowers the body or the weight always takes the eccentric seconds, and the way
 * that lifts it the concentric seconds, whichever comes first. A repetition that starts high
 * passes `eccentricStart<n>`, `bottom<n>`, `concentricStart<n>` and `top<n>`; one that starts
 * low passes `concentricStart<n>`, `top<n>`, `eccentricStart<n>` and `bottom<n>`. The seconds
 * at the lowest and at the highest position stay with those positions.
 *
 * @param props The count and the seconds, which way lowers, and the parts of a repetition
 *   before the way out and after the way back.
 * @returns The phases and the instants, by repetition.
 */
export function exerciseClock(props: exerciseClock.IProps): exerciseClock.IClock {
  const { count, tempo, pause, enter, release, lowers, before = [], after = [] } = props;
  const down = { start: "eccentricStart", seconds: tempo.eccentricDuration, end: "bottom", hold: tempo.bottomPauseDuration };
  const up = { start: "concentricStart", seconds: tempo.concentricDuration, end: "top", hold: pause };
  const [out, back] = lowers === "out" ? [down, up] : [up, down];
  const closes: string = release === undefined ? "end" : "release";
  const repetitions = Array.from({ length: count }, (_, i): exerciseClock.IRepetition => {
    const n: number = i + 1;
    const opens = (k: number): string => `${before[0]?.name ?? out.start}${k}`;
    return {
      n,
      opens: opens(n),
      leave: `${out.start}${n}`,
      reached: `${out.end}${n}`,
      turn: `${back.start}${n}`,
      home: `${back.end}${n}`,
      next: n < count ? opens(n + 1) : closes,
    };
  });
  const cycle = repetitions.flatMap((_, i): Phase[] => [
    ...before.map((part) => ({ ...part, name: `${part.name}${i + 1}` })),
    { name: `${out.start}${i + 1}`, length: out.seconds },
    { name: `${out.end}${i + 1}`, length: out.hold, still: true },
    { name: `${back.start}${i + 1}`, length: back.seconds },
    ...after.map((part) => ({ ...part, name: `${part.name}${i + 1}` })),
    { name: `${back.end}${i + 1}`, length: back.hold, still: true },
  ]);
  return {
    phases: [
      ...(enter === undefined ? [] : [
        { name: "prepare", length: half(enter), event: false }, { name: "entering", length: half(enter), event: false },
      ]),
      ...cycle,
      ...(release === undefined ? [] : [
        { name: "release", length: half(release) }, { name: "leaving", length: half(release), event: false },
      ]),
    ],
    names: { start: "enter", end: "relax" },
    repetitions,
    first: repetitions[0]!.opens,
    closes,
    held: { effort: out.hold > 0, rest: back.hold > 0 },
    decisive: `${out.end}${count}`,
  };
}

/** Companion types of {@link exerciseClock}. */
export namespace exerciseClock {
  /** The set and the shape of one repetition. */
  export interface IProps extends repeatedExercise.IRepetition {
    /** Which way of a repetition lowers the body or the weight. */
    lowers: "out" | "back";

    /** Parts of every repetition ahead of the way out, such as a step; none when absent. */
    before?: readonly Phase[];

    /** Parts of every repetition after the way back; none when absent. */
    after?: readonly Phase[];
  }

  /** The laid out set. */
  export interface IClock {
    readonly phases: readonly Phase[];
    readonly names: Readonly<Record<string, string>>;
    readonly repetitions: readonly IRepetition[];

    /** The first repetition begins; the start position has been taken. */
    readonly first: string;

    /** The start position is left for the entered one; `end` when the body keeps it. */
    readonly closes: string;

    /** Whether the body stays at the effort and in the start position. */
    readonly held: { readonly effort: boolean; readonly rest: boolean };

    /** The last effort. */
    readonly decisive: string;
  }

  /** The instants of one repetition. */
  export interface IRepetition {
    /** Its number, from 1. */
    readonly n: number;

    /** It begins. */
    readonly opens: string;

    /** The way out begins. */
    readonly leave: string;

    /** The effort is reached. */
    readonly reached: string;

    /** The way back begins. */
    readonly turn: string;

    /** The start position is reached again. */
    readonly home: string;

    /** The next repetition begins, or the set closes. */
    readonly next: string;
  }
}

function half(of: number): IAutoMovieMotionHumanPhases.Length {
  return { type: "part", of, share: 0.5 };
}
