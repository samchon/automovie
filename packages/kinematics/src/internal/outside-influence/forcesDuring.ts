import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { cutCurve } from "../curve-writing/cutCurve";
import { overwriteCurve } from "../curve-writing/overwriteCurve";
import { standCurve } from "../curve-writing/standCurve";
import type { IOutside } from "./IOutside";

/**
 * The forces from outside on some bodies over one time, each written over exactly that time.
 *
 * Outside of its own seconds a force is 0, and the place at which it acts stays where it was last.
 */
export function forcesDuring(
  outside: IOutside,
  bodies: readonly number[],
  interval: IAutoMovieMotionInterval,
): readonly AutoMovieKinematicsMassMovement.IApplied[] {
  if (bodies.length === 0) return [];
  const bodySet: ReadonlySet<number> | null =
    bodies.length > 1 ? new Set(bodies) : null;
  const singleBody: number = bodies[0]!;
  const matched: IOutside.IForce[] = [];
  const collect = (list: readonly IOutside.IForce[]): void => {
    for (let i: number = 0; i < list.length; ++i) {
      const entry: IOutside.IForce = list[i]!;
      if (bodySet !== null ? bodySet.has(entry.body) : entry.body === singleBody)
        matched.push(entry);
    }
  };
  collect(outside.influences.forces);
  for (let i: number = 0; i < outside.loads.length; ++i)
    collect(outside.loads[i]!.forces);
  if (matched.length === 0) return [];
  const result: AutoMovieKinematicsMassMovement.IApplied[] = [];
  const write = (
    curve: IAutoMovieStagedCurve,
    isForce: boolean,
    time: IAutoMovieMotionInterval,
  ): IAutoMovieStagedCurve => {
    const own: IAutoMovieStagedCurve = cutCurve(curve, time.start, time.end);
    const values: Float64Array = Float64Array.from(
      { length: own.width },
      (_, component) => own.coefficients[4 * component]!,
    );
    const before: IAutoMovieStagedCurve | null = isForce
      ? standCurve(own.kind, new Float64Array(own.width), interval)
      : null;
    return overwriteCurve({
      kind: own.kind,
      before,
      curve: own,
      values,
      time,
      life: interval,
    });
  };
  for (let i: number = 0; i < matched.length; ++i) {
    const { statement, force, moment, at } = matched[i]!;
    const start: number = Math.max(interval.start, force.times[0]!);
    const end: number = Math.min(interval.end, force.times.at(-1)!);
    if (start >= end) continue;
    const time: IAutoMovieMotionInterval = { start, end };
    result.push({
      statement,
      force: write(force, true, time),
      moment: moment === null ? null : write(moment, true, time),
      ...(at === undefined ? {} : { at: write(at, false, time) }),
    });
  }
  return result;
}
