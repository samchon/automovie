import type { IAutoMovieJointAxes, IAutoMovieJointAxesIssue } from "@automovie/interface";

import { validateClinicalJointAxesBasis } from "./validateClinicalJointAxesBasis";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";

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
    flexion: AutoMovieEngineVector3.normalize(axes.flexion),
    abduction: AutoMovieEngineVector3.normalize(axes.abduction),
    twist: AutoMovieEngineVector3.normalize(axes.twist),
    ...(axes.twistPlacement === undefined
      ? {}
      : { twistPlacement: axes.twistPlacement }),
    ...(axes.rotationOrder === undefined
      ? {}
      : { rotationOrder: axes.rotationOrder }),
  };
}
