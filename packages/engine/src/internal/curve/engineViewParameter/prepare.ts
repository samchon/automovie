import type { IAutoMovieConstructionOutlineParameter, IAutoMovieResult } from "@automovie/interface";

export function prepare(
  parameter: IAutoMovieConstructionOutlineParameter | undefined,
): IAutoMovieResult<IAutoMovieConstructionOutlineParameter | undefined> {
  if (parameter === undefined) return { success: true, value: undefined };
  if (parameter.type === "root")
    return { success: true, value: { ...parameter } };
  // Finite endpoints can still overflow their span.
  return parameter.top > parameter.bottom &&
    parameter.top - parameter.bottom < Infinity
    ? { success: true, value: { ...parameter } }
    : {
        success: false,
        reason:
          "angle parameter needs increasing endpoints and a representable span",
      };
}
