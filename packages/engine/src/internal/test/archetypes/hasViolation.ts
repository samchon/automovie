import {
  type AutoMovieViolationKind,
  type IAutoMovieConstraintViolation,
  type IAutoMovieConstraintValidation,
} from "@automovie/interface";

/** Match a violation kind and path fragment only on an unsuccessful validation. */
export function hasViolation(
  v: IAutoMovieConstraintValidation,
  kind: AutoMovieViolationKind,
  pathIncludes: string,
): boolean {
  return (
    v.success === false &&
    v.violations.some(
      (x: IAutoMovieConstraintViolation): boolean =>
        x.kind === kind && x.path.includes(pathIncludes),
    )
  );
}
