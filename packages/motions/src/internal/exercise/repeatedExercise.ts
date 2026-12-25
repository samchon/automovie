import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import type { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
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
  const way = wide === 0 ? null : p.into({ first: p.side, left: p.legs({ x: wide }), right: p.legs({ x: -wide }), pose: STANDS });
  const rested = (n: number): string => (pause === 0 ? `back${n}` : `rest${n}`);
  const [goes, comes] = [out / (passes.length + 1), back / (returns.length + 1)];
  /** When the foot or the heel that comes up is down. A foot is up from the start on, a heel in the effort alone. */
  const spans: readonly (readonly [from: string, to: string | null, sets: string | null])[] = lifts?.since === "ready" ? [["begin", "still", null], ["stood", null, rested(last)]]
    : [["begin", "ready", null], ...times.map((n) => [`back${n}`, n === last ? null : rested(n), stop === 0 ? `effort${n}` : `held${n}`] as const)];
  const period: number = out + stop + back + pause;
  const canRepeat: boolean = period > 0 && !(lifts?.since === "effort" && pause === 0);
  const allParts: readonly string[] = SIDES.flatMap((foot) => FOOT_PARTS.map((part) => `${foot}${part}`));
  const repeat: IExerciseCourse.IRepeat | undefined = !canRepeat ? undefined : {
    before: [...(way?.positions ?? []), { ...start, name: "ready", arrives: 0.8 }],
    beforeContacts: way !== null ? [...way.contacts, ...way.on(null)] : allParts.map((part): AutoMovieMotionPassage.ICourse.IContact =>
      lifts?.parts.includes(part)
        ? p.footing(part, {}, { from: "begin", to: lifts.since === "ready" ? "still" : "ready", sets: null })
        : p.footing(part, {}, { from: "begin", to: null, sets: null })),
    balanced: [{ from: way === null ? "begin" : "stance", to: null }],
    period,
    count: last,
    pass: [
      ...passes.map((pose, index): IExerciseCourse.IPassPosition => ({ ...pose, name: `passesx${index}`, at: (n) => `passes${n}x${index}`, share: ((index + 1) * goes) / period })),
      { ...effort, name: "effort", at: (n) => `effort${n}`, share: out / period },
      ...(stop === 0 ? [] : [{ ...effort, name: "held", at: (n: number) => `held${n}`, share: (out + stop) / period }]),
      ...returns.map((pose, index): IExerciseCourse.IPassPosition => ({ ...pose, name: `returnsx${index}`, at: (n) => `returns${n}x${index}`, share: (out + stop + (index + 1) * comes) / period })),
      { ...start, name: "back", at: (n) => `back${n}`, share: (out + stop + back) / period },
      ...(pause === 0 ? [] : [{ ...start, name: "rest", at: (n: number) => `rest${n}`, share: 1 }]),
    ],
    passContacts: way !== null || lifts?.since !== "effort" ? [] : allParts
      .filter((part) => lifts.parts.includes(part))
      .map((part): AutoMovieMotionReach.IRepeat.ITouch => {
        const { from: _from, to: _to, sets: _sets, ...join } = p.footing(part, {}, { from: "begin", to: null, sets: null });
        return { ...join, from: (out + stop + back) / period, to: 1, sets: (out + stop) / period };
      }),
    after: [{ ...STANDS, name: "stood", arrives: 0.8 }],
    afterContacts: way !== null || lifts === undefined ? [] : allParts
      .filter((part) => lifts.parts.includes(part))
      .map((part): AutoMovieMotionPassage.ICourse.IContact =>
        lifts.since === "ready"
          ? p.footing(part, {}, { from: "stood", to: null, sets: "begin" })
          : p.footing(part, {}, { from: "begin", to: null, sets: null })),
  };
  return {
    positions: [
      ...(way?.positions ?? []), { ...start, name: "ready", arrives: 0.8 },
      ...times.flatMap((n): readonly IExerciseCourse.IPosition[] => [
        ...passes.map((pose, index) => ({ ...pose, name: `passes${n}x${index}`, arrives: goes })), { ...effort, name: `effort${n}`, arrives: goes }, ...(stop === 0 ? [] : [{ ...effort, name: `held${n}`, arrives: stop }]),
        ...returns.map((pose, index) => ({ ...pose, name: `returns${n}x${index}`, arrives: comes })), { ...start, name: `back${n}`, arrives: comes }, ...(pause === 0 ? [] : [{ ...start, name: `rest${n}`, arrives: pause }]),
      ]),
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
    /** Seconds to the effort, held in it and back. */
    readonly tempo: readonly [number, number, number];

    /** Seconds between two repetitions. 0.3 when absent. */
    readonly pause?: number;

    /** Legs by which each foot stands farther out. */
    readonly wide?: number;

    /** The body at both ends, and between them on the way to the effort and back. */
    readonly start: IExerciseCourse.IPose;
    readonly passes?: readonly IExerciseCourse.IPose[];
    readonly returns?: readonly IExerciseCourse.IPose[];
    readonly effort: IExerciseCourse.IPose;

    /** Parts of the feet that come up, from the start on or in the effort alone. */
    readonly lifts?: { readonly parts: readonly string[]; readonly since: "ready" | "effort" };
  }
}
