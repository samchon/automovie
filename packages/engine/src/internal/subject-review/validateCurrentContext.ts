import { IAutoMovieSubjectReviewUnit, type IAutoMovieSubjectReviewCurrentContext } from "@automovie/interface";
import { AutoMovieEngineSha256DigestPattern } from "../../validation/AutoMovieEngineSha256DigestPattern";

/*
 * Throw unless the context names exactly the resolved unit and a canonical
 * compile, plan and runtime.
 */
export function validateCurrentContext(
  unit: IAutoMovieSubjectReviewUnit,
  current: IAutoMovieSubjectReviewCurrentContext,
): void {
  if (
    current.target.subject !== unit.description.id ||
    current.target.shot !== unit.target.shot ||
    current.revision !== unit.description.revision ||
    AutoMovieEngineSha256DigestPattern.test(current.compileFingerprint) ===
      false ||
    AutoMovieEngineSha256DigestPattern.test(current.planIdentity) === false
  )
    throw new Error(
      "Subject review current context must exactly name the resolved unit, current compile, ordered plan, and canonical runtime.",
    );
}
