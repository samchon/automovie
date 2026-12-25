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
  if (
    compilation === null ||
    compilation === undefined ||
    typeof compilation !== "object"
  )
    return refuseStored({
      producer,
      kind: "damaged",
      segments: [],
      value: null,
      expected: "A compiled staging with motion and report",
      reason: "No compilation object was given.",
      fix: "Pass the compilation returned by staging.compile.",
    });
  const { motion, report } = compilation;
  const errors: ReturnType<typeof refuseStored>["errors"][number][] = [];
  const hasMotion: boolean =
    motion !== null && motion !== undefined && typeof motion === "object";
  if (!hasMotion) {
    errors.push(
      ...refuseStored({
        producer,
        kind: "damaged",
        segments: ["motion"],
        value: null,
        expected: "A staged motion",
        reason: "The compilation has no motion.",
        fix: "Pass a compilation with both motion and report.",
      }).errors,
    );
  } else {
    const checked = AutoMovieKinematicsMotionChecking.check({ motion });
    if (!checked.success) errors.push(...checked.errors);
  }
  const hasReport: boolean =
    report !== null && report !== undefined && typeof report === "object";
  if (!hasReport) {
    errors.push(
      ...refuseStored({
        producer,
        kind: "damaged",
        segments: ["report"],
        value: null,
        expected: "A staging report",
        reason: "The compilation has no report.",
        fix: "Pass a compilation with both motion and report.",
      }).errors,
    );
  } else if (hasMotion) {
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
  }
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: compilation };
}
