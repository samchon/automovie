import type { IAutoMovieConstraintError, IAutoMovieValidation } from "@automovie/interface";

/** A ground imprint's refusal of one authored contact. */
export function refuseImprintContact(
  axis: string,
  value: number,
  fix: string,
): IAutoMovieValidation.IFailure<IAutoMovieConstraintError> {
  return {
    success: false,
    errors: [{
      domain: "constraint",
      kind: "physics",
      severity: "error",
      path: `$input.${axis}`,
      value,
      expected: "A contact consistent with the movement's rig, ground, and timing.",
      reason: "The authored contact does not match the displayed support.",
      fix,
    }],
  };
}
