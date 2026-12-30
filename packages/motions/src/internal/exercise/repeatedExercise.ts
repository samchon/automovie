import { sum } from "../statement/sum";
import { stanceWays } from "../whole-body/stanceWays";
import type { IExerciseCourse } from "./IExerciseCourse";
import { STANDS } from "./STANDS";
import type { exerciseBody } from "./exerciseBody";

/**
 * From a start to an effort and back, as often as the author says.
 *
 * The positions are `ready`, and for each repetition `effort<n>`, `held<n>`, the end of the rest in
 * it, `back<n>` and `rest<n>`, counted from 1, and then `stood`.
 */
export function repeatedExercise(
  p: exerciseBody.IBody,
  { tempo: [out, stop, back], pause, wide = 0, start, passes = [], returns = [], effort, lifts }: repeatedExercise.IRow,
): IExerciseCourse {
  const way = wide === 0
    ? null
    : p.into({
        ...stanceWays.STEPS,
        first: p.side,
        left: p.legs({ x: wide }),
        right: p.legs({ x: sum({ value: wide, factor: -1 }) }),
        pose: STANDS,
      });
  const between = (
    name: string,
    poses: readonly repeatedExercise.IPassed[],
  ): readonly IExerciseCourse.IRepeated[] =>
    poses.map((pose, index) => ({
      ...pose,
      name: `${name}x${index}`,
      as: (n) => `${name}${n}x${index}`,
    }));
  /** What is up from the start on, and not in the effort alone. */
  const up: readonly string[] = lifts?.since === "ready" ? lifts.parts : [];
  const feet = way === null || up.length > 0 ? p.feet() : [];
  const leaving = feet.filter(({ part }) => up.includes(part));
  return {
    goes: {
      positions: [
        ...(way?.positions ?? []),
        { ...start, name: "ready", arrives: 0.8 },
      ],
      contacts: way !== null
        ? [...way.contacts, ...way.on(null)]
        : leaving.map(({ on: down }) =>
            down({ from: "begin", to: "still", sets: null }),
          ),
      balanced: [{ from: way === null ? "begin" : "stance", to: null }],
    },
    rests: way === null ? feet.filter(({ part }) => !up.includes(part)) : [],
    set: p.set(p.same, () => ({
      positions: [
        ...between("passes", passes),
        { ...effort, name: "effort", arrives: out },
        ...(stop === 0 ? [] : [{ ...effort, name: "held", arrives: stop }]),
        ...between("returns", returns),
        { ...start, name: "back", arrives: back },
        ...(pause === 0 ? [] : [{ ...start, name: "rest", arrives: pause }]),
      ],
      lifts: lifts?.since === "effort"
        ? lifts.parts.map((part) => ({
            part,
            leaves: "begin",
            comes: "back",
            sets: stop === 0 ? "effort" : "held",
          }))
        : [],
    })),
    closes: {
      positions: [{ ...STANDS, name: "stood", arrives: 0.8 }],
      contacts: leaving.map(({ on: down }) =>
        down({ from: "stood", to: null, sets: "begin" }),
      ),
    },
  };
}
export namespace repeatedExercise {
  /** One exercise. */
  export interface IRow {
    /** Seconds to the effort, held in it and back to the start. The first and the last count from a pose on the way where there is one. */
    readonly tempo: readonly [number, number, number];

    /** Seconds between two repetitions. */
    readonly pause: number;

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
  export type IPassed = Omit<IExerciseCourse.IPosition, "name" | "sets">;
}
