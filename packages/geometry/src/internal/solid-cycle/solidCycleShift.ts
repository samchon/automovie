import { nearestCycle } from "../scalar-arithmetic/scalarArithmetic/nearestCycle";

export function solidCycleShift(
  v: number,
  reference: number,
  period: number | undefined,
): number {
  return period === undefined ? v : nearestCycle(v, reference, period);
}
