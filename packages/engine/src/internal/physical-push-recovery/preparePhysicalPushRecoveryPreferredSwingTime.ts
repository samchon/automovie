import type { AutoMovieEnginePhysicalOneStepCaptureRegion } from "../../physics/AutoMovieEnginePhysicalOneStepCaptureRegion";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { physicalPushRecoverySelectSwingTime } from "./physicalPushRecoverySelectSwingTime";
import { physicalPushRecoverySwingTimes } from "./physicalPushRecoverySwingTimes";

export function preparePhysicalPushRecoveryPreferredSwingTime(
  dt: number,
  region: (
    input: AutoMovieEnginePhysicalOneStepCaptureRegion.IInput,
  ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
): (input: AutoMovieEnginePhysicalOneStepCaptureRegion.IInput) => number {
  return (
    input: AutoMovieEnginePhysicalOneStepCaptureRegion.IInput,
  ): number => {
    return physicalPushRecoverySelectSwingTime(
      physicalPushRecoverySwingTimes(input.remaining, dt),
      (remaining) => region({ ...input, remaining }),
      (polygon) => polygon.length > 0,
    ).time;
  };
}
