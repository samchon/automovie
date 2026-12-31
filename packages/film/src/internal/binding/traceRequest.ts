import type {
  IAutoMovieCompilerDependency,
  IAutoMovieCompilerRequest,
} from "@automovie/interface";

const INCOMPLETE_DEPENDENCY: IAutoMovieCompilerDependency = Object.freeze({
  complete: false,
  digest: null,
});

/**
 * Observe all Compiler declaration reads and compiled-query hits executed inside
 * `operation` when `request.trace` is available; fail closed with
 * `{ complete: false, digest: null }` otherwise.
 */
export function traceRequest<Value>(
  request: Pick<IAutoMovieCompilerRequest, "trace">,
  operation: () => Value,
): traceRequest.IResult<Value> {
  if (typeof request.trace === "function") {
    return request.trace(() => operation());
  }
  return {
    value: operation(),
    dependency: INCOMPLETE_DEPENDENCY,
  };
}

export namespace traceRequest {
  export interface IResult<Value> {
    readonly value: Value;
    readonly dependency: IAutoMovieCompilerDependency;
  }
}
