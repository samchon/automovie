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
  return {
    positions: [
      ...(way?.positions ?? []), { ...start, name: "ready", arrives: 0.8 },
      ...times.flatMap((n): readonly IExerciseCourse.IPosition[] => [
        ...passes.map((pose, index) => ({ ...pose, name: `passes${n}x${index}`, arrives: goes })), { ...effort, name: `effort${n}`, arrives: goes }, ...(stop === 0 ? [] : [{ ...effort, name: `held${n}`, arrives: stop }]),
        ...returns.map((pose, index) => ({ ...pose, name: `returns${n}x${index}`, arrives: comes })), { ...start, name: `back${n}`, arrives: comes }, ...(pause === 0 ? [] : [{ ...start, name: `rest${n}`, arrives: pause }]),
      ]),
      { ...STANDS, name: "stood", arrives: 0.8 },
    ],
    contacts: way !== null ? [...way.contacts, ...way.on(null)] : SIDES.flatMap((foot) => FOOT_PARTS.map((part) => `${foot}${part}`)).flatMap((part) =>
      lifts?.parts.includes(part) ? spans.map(([from, to, sets]) => p.footing(part, {}, { from, to, sets })) : [p.footing(part, {}, { from: "begin", to: null, sets: null })]),
    balanced: [{ from: way === null ? "begin" : "stance", to: null }],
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
