import type {
  AutoMovieViolationKind,
  IAutoMovieConstraintViolation,
  IAutoMovieConstraintValidation,
} from "@automovie/interface";


/** Match an advisory kind and path fragment only on a successful validation. */
export function hasWarning(
  v: IAutoMovieConstraintValidation,
  kind: AutoMovieViolationKind,
  pathIncludes: string,
): boolean {
  return (
    v.success === true &&
    (v.warnings ?? []).some(
      (x: IAutoMovieConstraintViolation): boolean =>
        x.kind === kind && x.path.includes(pathIncludes),
    )
  );
}
