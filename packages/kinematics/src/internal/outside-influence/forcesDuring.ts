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
  { influences, loads }: IOutside,
  bodies: readonly number[],
  interval: IAutoMovieMotionInterval,
): readonly AutoMovieKinematicsMassMovement.IApplied[] {
  return [...influences.forces, ...loads.flatMap(({ forces }) => forces)].flatMap(
    (
      { body, statement, force, moment, at },
    ): readonly AutoMovieKinematicsMassMovement.IApplied[] => {
      const time: IAutoMovieMotionInterval = {
        start: Math.max(interval.start, force.times[0]!),
        end: Math.min(interval.end, force.times.at(-1)!),
      };
      if (!bodies.includes(body) || !(time.start < time.end)) return [];
      const write = (
        curve: IAutoMovieStagedCurve,
        isForce: boolean,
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
      return [
        {
          statement,
          force: write(force, true),
          moment: moment === null ? null : write(moment, true),
          ...(at === undefined ? {} : { at: write(at, false) }),
        },
      ];
    },
  );
}
