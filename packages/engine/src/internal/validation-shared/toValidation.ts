import type {
  IAutoMovieConstraintError,
  IAutoMovieConstraintViolation,
  IAutoMovieResult,
} from "@automovie/interface";

import { foldConstraintFindings } from "./foldConstraintFindings";

/** Partition collected findings and construct admitted data only on success. */
export function toValidation<T>(
  violations: readonly IAutoMovieConstraintViolation[],
  data: () => T,
): IAutoMovieResult<T, IAutoMovieConstraintError> {
  const { errors, ...advice }: ReturnType<typeof foldConstraintFindings> =
    foldConstraintFindings(violations);
  return errors.length === 0
    ? { success: true, value: data(), ...advice }
    : { success: false, errors, ...advice };
}
