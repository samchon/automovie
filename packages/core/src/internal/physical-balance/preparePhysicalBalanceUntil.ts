import type { AutoMovieCorePhysicalBalance } from "../../physics/dynamics/AutoMovieCorePhysicalBalance";
import { preparePhysicalBalanceSwing } from "./preparePhysicalBalanceSwing";

export function preparePhysicalBalanceUntil(
  scope: AutoMovieCorePhysicalBalance.IAssessment,
): (distance: number) => number {
  const ramp: number = scope.timing?.ramp ?? 0;
  const landing: number = scope.timing?.landing ?? 0;
  const { spent } = scope;
  const swing: (distance: number) => number =
    preparePhysicalBalanceSwing(scope);
  return (distance: number): number =>
    Math.max(0, ramp + swing(distance) + landing - spent);
}
