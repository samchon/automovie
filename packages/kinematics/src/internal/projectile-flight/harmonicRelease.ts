import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryViolationCollector,
} from "@automovie/geometry";
import type { IAutoMovieCompilerHarmonicRelease as Swing, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMoviePhysicsBalance as Balance } from "@automovie/physics";

import { constraintResult } from "../rig/constraintResult";

export const harmonicRelease: Swing["harmonicRelease"] = (input) => {
  const { hips, pivot, drop, floorOffset, landingRotation, settle } = input;
  const collector: AutoMovieGeometryViolationCollector = new AutoMovieGeometryViolationCollector();
  collector.unitQuaternion("landingRotation", landingRotation, "landing orientation");
  if (!(settle >= 0 && settle <= Number.MAX_VALUE))
    collector.push("range", "settle", "Supply nonnegative settling seconds.", settle);
  if (pivot.z !== hips.z)
    collector.push("range", "pivot.z", "Place the pivot in the hips' XY plane.", pivot.z);
  const validation = collector.toValidation();
  if (!validation.success) return validation;
  return constraintResult("$input", (): Swing.ILanding => {
    const { distance, below, release, air } = Balance.harmonicRelease(
      pivot.x - hips.x, pivot.y - hips.y, drop,
    );
    // The flight ends at the hip. Invert its rotated local offset to
    // locate the root, then shift the root along the world floor normal.
    const offset: IAutoMovieVector3 = Q.rotateVector(landingRotation, hips);
    const landing: IAutoMovieVector3 = {
      x: pivot.x + distance - offset.x,
      y: pivot.y - below - offset.y + floorOffset,
      z: pivot.z - offset.z,
    };
    const seconds: number = release + air + settle;
    if (!(Math.max(Math.abs(landing.x), Math.abs(landing.y), Math.abs(landing.z), seconds) <= Number.MAX_VALUE))
      throw new RangeError("The landing or elapsed time is outside the numerical range.");
    return { landing, release, air, seconds };
  });
};
