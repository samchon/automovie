import type { IAutoMovieArchetypeError } from "@automovie/interface";

/**
 * Name a refused collar width by the field the author wrote: the draw holds it to
 * the neck's length under the model's dimension, `collarWidth`.
 *
 * @param errors The draw's findings.
 * @param field The field the family takes its lead under.
 */
export function nameQuadrupedCollarWidth(
  errors: readonly IAutoMovieArchetypeError[],
  field: "collar" | "lead",
): IAutoMovieArchetypeError[] {
  return errors.map((error: IAutoMovieArchetypeError) =>
    error.axis === "collarWidth"
      ? { ...error, axis: `${field}.width`, path: `$input.${field}.width` }
      : error,
  );
}
