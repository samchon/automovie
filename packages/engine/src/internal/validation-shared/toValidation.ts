import type {
  IAutoMovieConstraintError,
  IAutoMovieConstraintViolation,
  IAutoMovieValidation,
} from "@automovie/interface";

import { foldConstraintFindings } from "./foldConstraintFindings";

/** Partition collected findings and construct admitted data only on success. */
export function toValidation<T>(
  violations: readonly IAutoMovieConstraintViolation[],
  data: () => T,
): IAutoMovieValidation<T, IAutoMovieConstraintError> {
  const { errors, ...advice }: ReturnType<typeof foldConstraintFindings> =
    foldConstraintFindings(violations);
  return errors.length === 0
    ? { success: true, data: data(), ...advice }
    : { success: false, errors, ...advice };
}
