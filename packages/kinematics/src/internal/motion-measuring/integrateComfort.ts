import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { IComfortUse } from "./IComfortUse";
import { comfortControls } from "./comfortControls";
import { comfortCuts } from "./comfortCuts";
import { coordinateCubic } from "./coordinateCubic";

/**
 * Integrate the comfort of a body and the measure of its way.
 *
 * The integral of a polynomial is its length times the mean of its control values. An
 * acceleration is a straight line between two knots, so its square has the integral
 * `h (a0^2 + a0 a1 + a1^2) / 3`. A speed that jumps at an impact adds nothing.
 */
export function integrateComfort(
  motion: IAutoMovieStagedMotion,
  body: IAutoMovieStagedBody,
  uses: readonly IComfortUse[],
  interval: IAutoMovieMotionInterval,
): IComfortIntegrals {
  const { start, end } = interval;
  const cuts: readonly number[] = [
    start,
    ...[...new Set(comfortCuts(motion, body, uses, interval))].filter((cut) => cut > start && cut < end).sort((
      a,
      b,
    ) => a - b),
    end,
  ];
  let [comfort, change]: [number, number] = [0, 0];
  for (const [index, to] of cuts.slice(1).entries())
    for (const { coordinate, parts } of uses) {
      const seconds: number = to - cuts[index]!;
      const cubic: Float64Array = coordinateCubic(
        motion,
        body,
        coordinate,
        cuts[index]!,
      );
      const { part, controls } = comfortControls(parts, cubic, seconds);
      const [a, b]: readonly number[] = [0, seconds].map((u) =>
        AutoMovieGeometryCubicPieceOperations.cubicAcceleration(cubic, 0, u),
      );
      comfort +=
        (seconds *
        controls.reduce((sum, one) => sum + one, 0)) / controls.length;
      change += (part.bend * seconds * (a! ** 2 + a! * b! + b! ** 2)) / 3;
    }
  return { comfort, change };
}

/** Two closed integrals over a time in which a body exists. */
interface IComfortIntegrals {
  /** Of the comfort, seconds. */
  readonly comfort: number;

  /** Of the squared accelerations with the weights of the comfort, per second cubed. */
  readonly change: number;
}
