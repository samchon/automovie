import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";

import type { repeatedExercise } from "./repeatedExercise";

/**
 * Lay a set's repetitions end to end with every repetition's instants under their own names.
 *
 * The way that lowers the body or the weight always takes the eccentric seconds, and the way
 * that lifts it the concentric seconds, whichever comes first. A repetition that starts high
 * passes `eccentricStart<n>`, `bottom<n>`, `concentricStart<n>` and `top<n>`; one that starts
 * low passes `concentricStart<n>`, `top<n>`, `eccentricStart<n>` and `bottom<n>`. The seconds
 * at the lowest and at the highest position stay with those positions. A way may pass
 * instants of its own, each at a share of the way's seconds or with seconds of its own.
 *
 * @param props The count and the seconds, which way lowers, the parts of a repetition before
 *   the way out and after the way back, and the instants passed on the ways.
 * @returns The phases and the instants, by repetition.
 */
export function exerciseClock(
  props: exerciseClock.IProps,
): exerciseClock.IClock {
  const { count, tempo, pause, enter, release, lowers, before = [], after = [] } = props;
  const down = {
    start: "eccentricStart",
    seconds: tempo.eccentricDuration,
    end: "bottom",
    hold: tempo.bottomPauseDuration,
  };
  const up = {
    start: "concentricStart",
    seconds: tempo.concentricDuration,
    end: "top",
    hold: pause,
  };
  const [out, back] = lowers === "out" ? [down, up] : [up, down];
  const closes: string = release === undefined ? "end" : "release";
  const repetitions = Array.from(
    { length: count },
    (_, i): exerciseClock.IRepetition => {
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
    },
  );
  const cycle = repetitions.flatMap((_, i): Phase[] => [
    ...before.map((part) => ({ ...part, name: `${part.name}${i + 1}` })),
    ...way(out, i + 1, props.out),
    { name: `${out.end}${i + 1}`, length: out.hold, still: true },
    ...way(back, i + 1, props.back),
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

    /** The instants passed on the way out, in order; none when absent. */
    out?: readonly IPassed[];

    /** The instants passed on the way back, in order; none when absent. */
    back?: readonly IPassed[];
  }

  /**
   * An instant passed on a way, by its name before the number of the repetition: at a share
   * of the way's seconds, between 0 and 1, or at the head of a part whose own `length` is
   * added to them.
   */
  export type IPassed =
    | { readonly name: string; readonly share: number }
    | { readonly name: string; readonly length: IAutoMovieMotionHumanPhases.Length };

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

type Phase = IAutoMovieMotionHumanPhases.IPhase<string>;

/** One way of repetition `n`, divided where it passes an instant. */
function way(
  { start, seconds }: { start: string; seconds: number }, n: number, passed: readonly exerciseClock.IPassed[] = [],
): readonly Phase[] {
  if (passed.length === 0) return [{ name: `${start}${n}`, length: seconds }];
  return [{ name: start, share: 0 }, ...passed].map((row, i): Phase => {
    if ("length" in row) return { name: `${row.name}${n}`, length: row.length };
    const next = passed.slice(i).find((later) => "share" in later);
    return {
      name: `${row.name}${n}`,
      length: {
        type: "part",
        of: seconds,
        share: (next !== undefined && "share" in next ? next.share : 1) - row.share,
      },
    };
  });
}

function half(of: number): IAutoMovieMotionHumanPhases.Length {
  return { type: "part", of, share: 0.5 };
}
