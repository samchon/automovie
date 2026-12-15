import type { AutoMovieCorePhysicalOneStepCaptureRegion } from "../../physics/dynamics/AutoMovieCorePhysicalOneStepCaptureRegion";
import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import { physicalPushRecoverySelectSwingTime } from "./physicalPushRecoverySelectSwingTime";
import { physicalPushRecoverySwingTimes } from "./physicalPushRecoverySwingTimes";

export function preparePhysicalPushRecoveryPreferredSwingTime(
  dt: number,
  region: (
    input: AutoMovieCorePhysicalOneStepCaptureRegion.IInput,
  ) => AutoMovieCorePhysicalPlanarPolygon.IPoint[],
): (input: AutoMovieCorePhysicalOneStepCaptureRegion.IInput) => number {
  return (
    input: AutoMovieCorePhysicalOneStepCaptureRegion.IInput,
  ): number => {
    return physicalPushRecoverySelectSwingTime(
      physicalPushRecoverySwingTimes(input.remaining, dt),
      (remaining) => region({ ...input, remaining }),
      (polygon) => polygon.length > 0,
    ).time;
  };
}
