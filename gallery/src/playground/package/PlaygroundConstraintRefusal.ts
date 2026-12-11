import type {
  IAutoMovieConstraintError,
  IAutoMovieError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Carry SDK constraints across strict gallery operations. */
export namespace PlaygroundConstraintRefusal {
  /** Record a finding at the first displayed frame where it occurs. */
  export type ObserveSample = (finding: IAutoMovieError) => void;

  /** Attach the displayed world witness to a sampled finding. */
  export function sampled<E extends IAutoMovieError>(
    error: E,
    subject: string,
    filmTime: number,
    point: IAutoMovieVector3,
  ): E {
    return {
      ...error,
      location: {
        ...error.location,
        subject: error.location?.subject ?? subject,
        filmTime: error.location?.filmTime ?? filmTime,
        point: error.location?.point ?? point,
      },
    };
  }

  /** Describe an invalid authored placement or motion input. */
  export function finding(
    subject: string,
    path: string,
    value: unknown,
    reason: string,
    fix: string,
    kind: IAutoMovieConstraintError["kind"] = "type",
  ): IAutoMovieConstraintError {
    return {
      domain: "constraint",
      kind,
      severity: "error",
      path,
      value,
      expected: fix,
      reason,
      fix,
      location: { subject },
    };
  }

  /** Refuse an input that cannot supply a playable value. */
  export function unavailable(
    subject: string,
    path: string,
    value: unknown,
    reason: string,
    fix: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> {
    return { success: false, value: null, errors: [finding(subject, path, value, reason, fix)] };
  }

  /** Add the placed subject without losing existing witness coordinates. */
  export function located<T, E extends IAutoMovieError, F>(
    result: IAutoMovieResult<T, E, F>,
    subject: string,
  ): IAutoMovieResult<T, E, F> {
    const place = (error: E): E => ({
      ...error,
      location: { ...error.location, subject: error.location?.subject ?? subject },
    });
    const warnings = result.warnings?.map(place);
    return result.success
      ? { ...result, ...(warnings === undefined ? {} : { warnings }) }
      : { ...result, errors: result.errors.map(place), ...(warnings === undefined ? {} : { warnings }) };
  }
}
