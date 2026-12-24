import type {
  IAutoMovieStagingCompilation,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionChecking } from "@automovie/kinematics";

import { refuseStored } from "./refuseStored";

/**
 * Test that the motion is whole and that the report belongs to it.
 *
 * All faults come together. The path of a fault of the motion begins in the motion,
 * and that of a report begins with `report`.
 */
export function checkCompilation(
  compilation: IAutoMovieStagingCompilation,
  producer: string,
): IAutoMovieStagingResult<IAutoMovieStagingCompilation> {
  const { motion, report } = compilation;
  const checked = AutoMovieKinematicsMotionChecking.check({ motion });
  const errors: ReturnType<typeof refuseStored>["errors"][number][] = checked.success
    ? []
    : [...checked.errors];
  for (const [field, found, wanted] of [
    ["motion", report.motion, motion.digest],
    ["staging", report.staging, motion.staging],
  ] as const)
    if (found !== wanted) errors.push(...refuseStored({
      producer, kind: "damaged", segments: ["report", field], value: found,
      expected: `The motion's own ${wanted}`,
      reason: `The report belongs to another ${field} than the motion beside it.`,
      fix: "Give motion and report of one compilation.",
    }).errors);
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: compilation };
}
