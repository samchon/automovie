import type { AutoMovieCorePhysicalBalance } from "../../physics/dynamics/AutoMovieCorePhysicalBalance";
import { physicalBalanceDuration } from "./physicalBalanceDuration";

export function preparePhysicalBalanceSwing(
  scope: AutoMovieCorePhysicalBalance.IAssessment,
): (distance: number) => number {
  const { timing } = scope;
  if (!timing) {
    const declared: number = scope.input.swingDuration ?? 0;
    return (): number => declared;
  }
  const { height, acceleration } = timing;
  return (distance: number): number =>
    physicalBalanceDuration(distance, height, acceleration);
}
