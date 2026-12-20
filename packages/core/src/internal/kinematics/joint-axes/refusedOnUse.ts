import { AutoMovieGeometryKinematicsOperations } from "@automovie/geometry";
import type {
  IAutoMovieJointAxes,
  IAutoMovieJointAxesIssue,
} from "@automovie/interface";

const validateClinicalJointAxesBasis = AutoMovieGeometryKinematicsOperations.validateClinicalJointAxesBasis;

/**
 * Prepare a reader of one basis, or defer a malformed basis's refusal to the
 * reader's use, so a basis that refuses refuses only its own bone's reads.
 *
 * @param axes The basis, or undefined for the default one.
 * @param path The basis's path in a refusal.
 * @param prepare Prepares the reader of an admitted basis.
 * @param refused Builds the reader that throws the refusal when used.
 * @returns The reader.
 */
export function refusedOnUse<Prepared>(
  axes: IAutoMovieJointAxes | undefined,
  path: string,
  prepare: () => Prepared,
  refused: (refuse: () => never) => Prepared,
): Prepared {
  const issue: IAutoMovieJointAxesIssue | undefined =
    axes === undefined
      ? undefined
      : validateClinicalJointAxesBasis(axes, path)[0];
  return issue === undefined
    ? prepare()
    : refused((): never => {
        throw new Error(`${issue.path} ${issue.expected}`);
      });
}
