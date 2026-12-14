import type { IAffine as IMotionCycleDistanceAffine } from "./IAffine";
import { logRemainder as motionCycleDistanceLogRemainder } from "./logRemainder";

/**
 * `∫ v dv / (a (L0 + c v))` from `from` to `to`, in the cancellation-free
 * form the namespace comment derives.
 */
export function prepareAffineTurns(
  { base, slope }: IMotionCycleDistanceAffine,
  from: number,
  acceleration: number,
): (to: number) => number {
  const length: number = base + slope * from;
  if (slope === 0)
    return (to: number): number =>
      (((from + to) / 2) * (to - from)) / length / acceleration;
  const squared: number = length * length;
  return (to: number): number => {
    const delta: number = to - from;
    const u: number = (slope * delta) / length;
    return (
      ((from * delta) / length +
        (base * delta * delta * motionCycleDistanceLogRemainder(u)) / squared) /
      acceleration
    );
  };
}
