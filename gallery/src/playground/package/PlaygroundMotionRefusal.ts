import type { IAutoMovieMotionError, IAutoMovieResult } from "@automovie/interface";

/** Carry findings across strict gallery operations. */
export namespace PlaygroundMotionRefusal {
  /** An operation cannot supply the requested admitted motion. */
  export interface IFailure {
    readonly type: "gallery-motion";
    readonly errors: readonly IAutoMovieMotionError[];
    readonly warnings?: readonly IAutoMovieMotionError[];
  }

  /** Identify a finding passed through a strict operation. */
  export function is(error: unknown): error is IFailure {
    return typeof error === "object" && error !== null &&
      "type" in error && error.type === "gallery-motion";
  }

  /** Describe a located finding using its authored correction. */
  export function describe(error: IAutoMovieMotionError): string {
    const anchor: string = [error.performer, error.act].filter(Boolean).join(".");
    const occurrence: string = error.instance === 0 ? "" : `#${error.instance}`;
    const place: string = anchor === "" ? "" : `${anchor}${occurrence} `;
    const feasible: string = error.feasible === null ? "" : ` Feasible values are ${error.expected}.`;
    return `${place}${error.axis}: ${error.reason}.${feasible} ${error.fix}`;
  }

  /** Read the admitted motion or propagate all of its findings. */
  export function read<T>(
    result: IAutoMovieResult<T, IAutoMovieMotionError, unknown>,
  ): T {
    if (!result.success)
      throw {
        type: "gallery-motion",
        errors: result.errors,
        ...(result.warnings === undefined ? {} : { warnings: result.warnings }),
      } satisfies IFailure;
    return result.value;
  }
}
