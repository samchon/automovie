import type {
  IAutoMovieJointAxes,
  IAutoMovieJointAxesIssue,
} from "@automovie/interface";

import { normalize } from "../../vectors/vector3/normalize";
import { validateClinicalJointAxesBasis } from "./validateClinicalJointAxesBasis";

/**
 * Admit a clinical axis basis and return its unit axes.
 */
export function normalizeClinicalJointAxes(
  axes: IAutoMovieJointAxes,
  path: string,
  Refusal: new (message: string) => Error = Error,
): IAutoMovieJointAxes {
  const issues: IAutoMovieJointAxesIssue[] =
    validateClinicalJointAxesBasis(axes, path);
  if (issues.length !== 0) {
    const issue: IAutoMovieJointAxesIssue = issues[0]!;
    throw new Refusal(`${issue.path} ${issue.expected}`);
  }
  return {
    flexion: normalize(axes.flexion),
    abduction: normalize(axes.abduction),
    twist: normalize(axes.twist),
    ...(axes.twistPlacement === undefined
      ? {}
      : { twistPlacement: axes.twistPlacement }),
    ...(axes.rotationOrder === undefined
      ? {}
      : { rotationOrder: axes.rotationOrder }),
  };
}
