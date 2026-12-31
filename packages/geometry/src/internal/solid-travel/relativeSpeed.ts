import { adjacentFloat64 } from "../binary64/binary64Operations";
import {
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  sqrtMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ITraveller } from "./ITraveller";

/**
 * Bound the relative speed of two surface points throughout a common pace.
 * Subtract the exact translation velocities before rounding. A shared ride
 * contributes no travel even when its stops have different times.
 */
export function relativeSpeed(
  first: ITraveller,
  own: ITraveller.ISolid,
  second: ITraveller,
  other: ITraveller.ISolid,
  time: number,
): number {
  const a: number = first.passed(time);
  const b: number = second.passed(time);
  const left: ITraveller.IStop | undefined = first.stops[a];
  const right: ITraveller.IStop | undefined = second.stops[b];
  const endA: ITraveller.IStop | undefined = first.stops[a + 1];
  const endB: ITraveller.IStop | undefined = second.stops[b + 1];
  const durationA: IMotionKeyFraction | null = left && endA ? subtractMotionKeyFractions(toMotionKeyFraction(endA.time), toMotionKeyFraction(left.time)) : null;
  const durationB: IMotionKeyFraction | null = right && endB ? subtractMotionKeyFractions(toMotionKeyFraction(endB.time), toMotionKeyFraction(right.time)) : null;
  let speed: IMotionKeyFraction = MOTION_KEY_ZERO;
  for (const key of ["x", "y", "z"] as const) {
    const x: IMotionKeyFraction = durationA
      ? divideMotionKeyFractions(subtractMotionKeyFractions(toMotionKeyFraction(endA!.position[key]), toMotionKeyFraction(left!.position[key])), durationA) : MOTION_KEY_ZERO;
    const y: IMotionKeyFraction = durationB
      ? divideMotionKeyFractions(subtractMotionKeyFractions(toMotionKeyFraction(endB!.position[key]), toMotionKeyFraction(right!.position[key])), durationB) : MOTION_KEY_ZERO;
    const v: IMotionKeyFraction = subtractMotionKeyFractions(x, y);
    speed = addMotionKeyFractions(speed, multiplyMotionKeyFractions(v, v));
  }
  let bound: number = sqrtMotionKeyFraction(speed, 1);
  for (const [traveller, solid] of [[first, own], [second, other]] as const) {
    const turn: number = traveller.angularSpeed(time);
    if (turn === 0 || solid.reach === 0) continue;
    const angular: number = turn * solid.reach;
    if (angular >= Number.MAX_VALUE) return Infinity;
    const total: number = bound + adjacentFloat64(angular, true);
    if (total >= Number.MAX_VALUE) return Infinity;
    bound = adjacentFloat64(total, true);
  }
  return bound;
}
