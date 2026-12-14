import {
  IAutoMovieSubjectReviewUnit,
  type IAutoMovieSubjectReviewCurrentContext,
} from "@automovie/interface";

import { SHA256_DIGEST_PATTERN } from "../model-validation/SHA256_DIGEST_PATTERN";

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
    SHA256_DIGEST_PATTERN.test(current.compileFingerprint) ===
      false ||
    SHA256_DIGEST_PATTERN.test(current.planIdentity) === false
  )
    throw new Error(
      "Subject review current context must exactly name the resolved unit, current compile, ordered plan, and canonical runtime.",
    );
}
