import type {
  IAutoMoviePreparationHost as Host,
  IAutoMovieCompilerRequest,
} from "@automovie/interface";

/** Time a named preparation phase through the active compiler request's observer. */
export function preparationSpan<T>(
  phase: Host.Phase,
  _id: string,
  operation: () => T,
  request?: Pick<IAutoMovieCompilerRequest, "observe">,
): T {
  return request?.observe
    ? request.observe("motion." + phase, operation)
    : operation();
}
