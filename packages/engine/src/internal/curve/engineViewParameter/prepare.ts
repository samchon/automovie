import type {
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieResult,
} from "@automovie/interface";

/**
 * Copy a root or angle map with finite endpoints in millimetres.
 *
 * An angle map needs a positive representable span. `undefined` keeps the
 * station identity; an invalid map returns its diagnostic.
 */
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
