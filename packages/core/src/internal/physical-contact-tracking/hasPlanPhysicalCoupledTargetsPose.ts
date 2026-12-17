import type { IAutoMoviePoses } from "@automovie/interface";

import type { PlanPhysicalCoupledTargetsPlan } from "./PlanPhysicalCoupledTargetsPlan";

export function hasPlanPhysicalCoupledTargetsPose(
  actual: PlanPhysicalCoupledTargetsPlan["actual"],
  body: string,
  bone: string,
): boolean {
  const poses: IAutoMoviePoses | undefined = actual[body];
  return (
    Object.hasOwn(actual, body) &&
    poses !== undefined &&
    Object.hasOwn(poses, bone)
  );
}
