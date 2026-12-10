import {
  type AutoMovieViolationKind,
  type IAutoMovieConstraintError,
  type IAutoMovieValidation,
} from "@automovie/interface";

/** Match a violation kind and path fragment only on an unsuccessful validation. */
export function hasViolation(
  v: IAutoMovieValidation<unknown, IAutoMovieConstraintError>,
  kind: AutoMovieViolationKind,
  pathIncludes: string,
): boolean {
  return (
    v.success === false &&
    v.errors.some(
      (x: IAutoMovieConstraintError): boolean =>
        x.kind === kind && x.path.includes(pathIncludes),
    )
  );
}
