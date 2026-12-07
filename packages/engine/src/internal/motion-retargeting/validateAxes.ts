import {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { validateClinicalJointAxesBasis } from "../kinematics/joint-axes/validateClinicalJointAxesBasis";

export function validateAxes(
  label: "sourceJointAxes" | "targetJointAxes",
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  collector: IAutoMovieViolationCollector,
): void {
  for (const [bone, table] of Object.entries(axes) as [
    AutoMovieHumanoidBone,
    IAutoMovieJointAxes,
  ][])
    for (const issue of validateClinicalJointAxesBasis(
      table,
      `$input.${label}.${bone}`,
    ))
      collector.push("range", issue.path, issue.expected, issue.value);
}
