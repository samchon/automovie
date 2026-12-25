import type { IAutoMovieModelConstraint } from "@automovie/interface";

/** What a padded piece of armour keeps free inside for the body that wears it. */
export function kendoRoom<Dimension extends string>(
  terms: IAutoMovieModelConstraint<Dimension>["terms"],
  room: string,
): IAutoMovieModelConstraint<Dimension> {
  return { terms, minimum: 0, reason: `The padding leaves room for ${room}.` };
}
