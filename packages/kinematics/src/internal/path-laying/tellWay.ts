import type { StagedFinding } from "../staged-answers/StagedFinding";
import { refuseWay } from "./refuseWay";

/**
 * Tell what is wrong with a way that is laid all the same.
 *
 * @param segments Path from the statement of the way to what is wrong.
 * @param severity An error where the way misses something that is stated, and a warning where it
 *   meets everything by something that nobody stated.
 */
export function tellWay(
  finding: Parameters<typeof refuseWay>[1],
  segments: readonly (string | number)[],
  severity: StagedFinding["severity"] = "error",
): StagedFinding {
  const [told] = refuseWay(
    "AutoMovieKinematicsPathLaying.lay",
    finding,
    segments,
  ).errors;
  return { ...told!, severity };
}
