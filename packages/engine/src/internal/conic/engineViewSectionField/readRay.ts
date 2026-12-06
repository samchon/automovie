import type { IAutoMovieViewConic, IAutoMovieViewSectionField } from "@automovie/interface";
import { evaluate } from "../engineViewSectionReading/evaluate";
import { validate } from "../engineViewSectionReading/validate";

import { failure } from "./failure";

/**
 * Read the source 2-jet of a ray from this same preparation.
 *
 * The ray must come from `prepared.geometry` without rewrap or reflection, so
 * the numeric inverse is not repeated.
 */
export function readRay(
  prepared: IAutoMovieViewSectionField.IPrepared,
  ray: IAutoMovieViewConic.IRay,
): IAutoMovieViewSectionField.IRead {
  const fault: string | null =
    validate(prepared);
  return fault === null
    ? evaluate(prepared, ray)
    : failure(fault);
}
