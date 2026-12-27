import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  addMotionKeyFractions as add,
  divideMotionKeyFractions as divide,
  multiplyMotionKeyFractions as multiply,
  subtractMotionKeyFractions as subtract,
  toMotionKeyFraction as fraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ITraveller } from "./ITraveller";
import { rotateFractions } from "./rotateFractions";

/** Give the centre at both ends of one common pace cell, or null for a turning offset. */
export function linearCentre(
  traveller: ITraveller,
  offset: IAutoMovieVector3,
  start: number,
  end: number,
): readonly [readonly IMotionKeyFraction[], readonly IMotionKeyFraction[]] | null {
  const index: number = traveller.passed(start);
  const from: ITraveller.IStop = traveller.stops[Math.max(index, 0)]!;
  const to: ITraveller.IStop | undefined = index < 0 ? undefined : traveller.stops[index + 1];
  const local: IMotionKeyFraction[] = [offset.x, offset.y, offset.z].map(fraction);
  const centred: boolean = offset.x === 0 && offset.y === 0 && offset.z === 0;
  const shift: readonly IMotionKeyFraction[] = centred ? local : rotateFractions(from.rotation, local, false);
  // Equal endpoint offsets lie on the axis of the shorter turn.
  if (to && !centred) {
    const last: readonly IMotionKeyFraction[] = rotateFractions(to.rotation, local, false);
    if (shift.some((x, i) => subtract(x, last[i]!).numerator !== 0n)) return null;
  }
  const axes = ["x", "y", "z"] as const;
  const point = (stop: ITraveller.IStop): IMotionKeyFraction[] =>
    axes.map((key, i) => add(fraction(stop.position[key]), shift[i]!));
  const first: IMotionKeyFraction[] = point(from);
  if (!to || (start === from.time && start === end)) return [first, first];
  if (start === from.time && end === to.time) return [first, point(to)];
  // Each traveller can have different stop times. Keep both positive
  // denominators exact, including when one sees only part of a stop.
  const duration: IMotionKeyFraction = subtract(fraction(to.time), fraction(from.time));
  const step: IMotionKeyFraction[] = axes.map((key) =>
    divide(subtract(fraction(to.position[key]), fraction(from.position[key])), duration),
  );
  function centre(second: number): readonly IMotionKeyFraction[] {
    if (second === from.time) return first;
    const elapsed: IMotionKeyFraction = subtract(fraction(second), fraction(from.time));
    return first.map((coordinate, i) => add(coordinate, multiply(elapsed, step[i]!)));
  }
  const initial: readonly IMotionKeyFraction[] = centre(start);
  return [initial, start === end ? initial : centre(end)];
}
