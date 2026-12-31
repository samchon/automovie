import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { requireArchetypeFixture } from "./requireArchetypeFixture";

/**
 * The range that a published size covers, with constant expressions at its ends resolved to
 * numbers. A single size is both of its ends.
 */
export function archetypeRange(
  size: IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>> | IAutoMovieModelValue,
): IAutoMovieModelBand {
  if ("minimum" in size) {
    const end = (bound: IAutoMovieModelDeclaration.IExpression<never>): number =>
      requireArchetypeFixture(AutoMovieGeometryModel.evaluatePartExpression(bound, {}, {}, size.unit));
    return { ...size, minimum: end(size.minimum), maximum: end(size.maximum) };
  }
  const { value, ...rest } = size;
  return { minimum: value, maximum: value, ...rest };
}
