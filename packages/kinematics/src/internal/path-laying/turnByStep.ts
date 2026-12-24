import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IWayPart } from "./IWayPart";
import { crossStates } from "./crossStates";
import { fitTurns } from "./fitTurns";
import { readPart } from "./readPart";
import { turnBetween } from "./turnBetween";

/**
 * Turn from one attitude to another about one axis by the eased step, at rest at both ends.
 *
 * The turn goes the shorter way round. With half a turn both are as long, and the one that
 * the four numbers state is taken.
 *
 * @param bends Shares at which the pieces of the eased step meet.
 * @returns The four numbers over the parameter from `from` to `to`.
 */
export function turnByStep(
  begin: readonly number[],
  end: readonly number[],
  from: number,
  to: number,
  bends: readonly [number, number],
  tolerance: number,
): IWayPart {
  if (turnBetween(begin, end) === 0)
    return { times: [from, to], coefficients: begin.flatMap((
    value,
  ) => [value, 0, 0, 0]) };
  const cosine: number = begin.reduce(
    (sum, value, c) => sum + value * end[c]!,
    0,
  );
  const side: number = cosine < -EVEN ? -1 : 1;
  const across: readonly number[] = end.map(
    (value, c) => side * value - side * cosine * begin[c]!,
  );
  const sine: number = Math.sqrt(
    across.reduce((sum, value) => sum + value * value, 0),
  );
  const whole: number = AutoMovieGeometryMath.atan2(sine, side * cosine);
  const step: IWayPart = crossStates(bends)(
    from,
    to,
    { value: [0], slope: [0], bend: [0] },
    { value: [1], slope: [0], bend: [0] },
  );
  const rest: readonly number[] = begin.map(() => 0);
  // The eased step is known in closed form, so the halving ends long before the most knots.
  return fitTurns(
    (at) => {
      const angle: number = whole * readPart(step, 1, at)[0]!;
      const [along, aside] = [
        AutoMovieGeometryMath.cos(angle),
        AutoMovieGeometryMath.sin(angle) / sine,
      ];
      return begin.map((value, c) => along * value + aside * across[c]!);
    },
    step.times,
    [rest, rest],
    begin,
    tolerance,
  ).part;
}

/** Cosine of half of a turn below which both ways round are as long. */
const EVEN = 1e-9;
