import type {
  IAutoMovieConstraintError,
  IAutoMovieErrorRange,
  IAutoMovieResult,
} from "@automovie/interface";

/** Carry SDK constraints across strict gallery operations. */
export namespace PlaygroundConstraintRefusal {
  /** An SDK constraint and the range it may provide. */
  export interface IFinding extends IAutoMovieConstraintError {
    readonly feasible?: IAutoMovieErrorRange | null;
  }

  /** An operation cannot supply its requested admitted value. */
  export interface IFailure {
    readonly type: "gallery-constraint";
    readonly subject: string;
    readonly errors: readonly IFinding[];
  }

  /** Identify a refusal passed through a strict operation. */
  export function is(error: unknown): error is IFailure {
    return typeof error === "object" && error !== null &&
      "type" in error && error.type === "gallery-constraint";
  }

  /** Make a failure record with its placed subject. */
  export function failure(subject: string, errors: readonly IFinding[]): IFailure {
    return { type: "gallery-constraint", subject, errors };
  }

  /** Return the admitted value required by the caller. */
  export function read<T>(
    result: IAutoMovieResult<T, IFinding, unknown>,
    subject: string,
  ): T {
    if (!result.success) throw failure(subject, result.errors);
    return result.value;
  }
}
