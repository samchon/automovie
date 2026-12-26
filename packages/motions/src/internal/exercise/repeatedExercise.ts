import type { IAutoMovieNumberSum } from "@automovie/interface";

import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { sum } from "../statement/sum";
import { FOOT_PARTS } from "../whole-body/FOOT_PARTS";
import { SIDES } from "../whole-body/SIDES";
import type { IExerciseCourse } from "./IExerciseCourse";
import { STANDS } from "./STANDS";
import type { exerciseBody } from "./exerciseBody";

/**
 * From a start to an effort and back, twice unless a count is stated.
 *
 * The positions are `ready`, and for each repetition `effort<n>`, `held<n>`, the end of the rest in
 * it, `back<n>` and `rest<n>`, counted from 1, and then `stood`.
 */
export function repeatedExercise(p: exerciseBody.IBody, { tempo: [out, stop, back], pause = 0.3, wide = 0, start, passes = [], returns = [], effort, lifts }: repeatedExercise.IRow): IExerciseCourse {
  const times: readonly number[] = p.times(2);
  const last: number = times.length;
  const way = wide === 0 ? null : p.into({ first: p.side, left: p.legs({ x: wide }), right: p.legs({ x: sum({ value: wide, factor: -1 }) }), pose: STANDS });
  const rested = (n: number): string => (pause === 0 ? `back${n}` : `rest${n}`);
  /** One repetition in order: the pose of each position, its names in a pass and in a course, and seconds since the one before. */
  const beats: readonly IBeat[] = [
    ...passes.map(({ arrives: seconds, ...pose }, index): IBeat => ({ pose, seconds, name: `passesx${index}`, at: (n) => `passes${n}x${index}` })),
    { pose: effort, seconds: out, name: "effort", at: (n) => `effort${n}` },
    ...(stop === 0 ? [] : [{ pose: effort, seconds: stop, name: "held", at: (n: number) => `held${n}` }]),
    ...returns.map(({ arrives: seconds, ...pose }, index): IBeat => ({ pose, seconds, name: `returnsx${index}`, at: (n) => `returns${n}x${index}` })),
    { pose: start, seconds: back, name: "back", at: (n) => `back${n}` },
    ...(pause === 0 ? [] : [{ pose: start, seconds: pause, name: "rest", at: (n: number) => `rest${n}` }]),
  ];
  /** When the foot or the heel that comes up is down. A foot is up from the start on, a heel in the effort alone. */
  const spans: readonly (readonly [from: string, to: string | null, sets: string | null])[] = lifts?.since === "ready" ? [["begin", "still", null], ["stood", null, rested(last)]]
    : [["begin", "ready", null], ...times.map((n) => [`back${n}`, n === last ? null : rested(n), stop === 0 ? `effort${n}` : `held${n}`] as const)];
  const period: IAutoMovieNumberSum = sum(...beats.map(({ seconds }) => seconds));
  // Per-rep lifting contacts (`lifts.since === "effort"`) keep their flat course so `sets` never wraps across a pass boundary or splits the final `[back<last>, null]` contact.
  const canRepeat: boolean = lifts?.since !== "effort";
  const allParts: readonly string[] = SIDES.flatMap((foot) => FOOT_PARTS.map((part) => `${foot}${part}`));
  const repeat: IExerciseCourse.IRepeat | undefined = !canRepeat ? undefined : {
    before: [...(way?.positions ?? []), { ...start, name: "ready", arrives: 0.8 }],
    beforeContacts: way !== null ? [...way.contacts, ...way.on(null)] : allParts.map((part): AutoMovieMotionPassage.ICourse.IContact =>
      lifts?.parts.includes(part)
        ? p.footing(part, {}, { from: "begin", to: "still", sets: null })
        : p.footing(part, {}, { from: "begin", to: null, sets: null })),
    balanced: [{ from: way === null ? "begin" : "stance", to: null }],
    period,
    count: last,
    // Each lies at the seconds up to it out of those of the pass, and the last one at its end.
    pass: beats.map(({ pose, name, at }, index): IExerciseCourse.IPassPosition => ({
      ...pose, name, at, ...(index === beats.length - 1 ? { share: 1 } : { share: sum(...beats.slice(0, index + 1).map(({ seconds }) => seconds)), of: period }),
    })),
    passContacts: [],
    after: [{ ...STANDS, name: "stood", arrives: 0.8 }],
    afterContacts: way !== null || lifts === undefined ? [] : allParts
      .filter((part) => lifts.parts.includes(part))
      .map((part): AutoMovieMotionPassage.ICourse.IContact => p.footing(part, {}, { from: "stood", to: null, sets: "begin" })),
  };
  return {
    positions: [
      ...(way?.positions ?? []), { ...start, name: "ready", arrives: 0.8 },
      ...times.flatMap((n) => beats.map(({ pose, at, seconds }): IExerciseCourse.IPosition => ({ ...pose, name: at(n), arrives: seconds }))),
      { ...STANDS, name: "stood", arrives: 0.8 },
    ],
    contacts: way !== null ? [...way.contacts, ...way.on(null)] : allParts.flatMap((part) =>
      lifts?.parts.includes(part) ? spans.map(([from, to, sets]) => p.footing(part, {}, { from, to, sets })) : [p.footing(part, {}, { from: "begin", to: null, sets: null })]),
    balanced: [{ from: way === null ? "begin" : "stance", to: null }],
    ...(repeat === undefined ? {} : { repeat }),
  };
}
export namespace repeatedExercise {
  /** One exercise. */
  export interface IRow {
    /** Seconds to the effort, held in it and back to the start. The first and the last count from a pose on the way where there is one. */
    readonly tempo: readonly [number, number, number];

    /** Seconds between two repetitions. 0.3 when absent. */
    readonly pause?: number;

    /** Legs by which each foot stands farther out. */
    readonly wide?: number;

    /** The body at both ends, and between them on the way to the effort and back. */
    readonly start: IExerciseCourse.IPose;
    readonly passes?: readonly IPassed[];
    readonly returns?: readonly IPassed[];
    readonly effort: IExerciseCourse.IPose;

    /** Parts of the feet that come up, from the start on or in the effort alone. */
    readonly lifts?: { readonly parts: readonly string[]; readonly since: "ready" | "effort" };
  }

  /** A pose on the way, and seconds to it from the one before. */
  export type IPassed = Omit<IExerciseCourse.IPosition, "name">;
}

/** One position of a repetition. */
interface IBeat {
  readonly pose: IExerciseCourse.IPose;
  readonly seconds: number;

  /** Its name in a pass, and that of repetition `n`, counted from 1. */
  readonly name: string;
  readonly at: (n: number) => string;
}
