import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "./PartMeasure";
import { passedOn } from "./passedOn";

/**
 * Let a family draw each size that its author leaves open from its published range.
 *
 * A stated number is the size, and a stated relation is bound to it. The seed is that of the
 * use of the part, and without one a range gives its middle.
 *
 * @param family The name of the draw.
 * @param units The unit of each size.
 * @param bands The published range or value of each size that is drawn.
 * @param sizes What the author states.
 * @param build The part from the names of its sizes.
 */
export function declareDrawnPart<Dimension extends string>(
  family: string,
  units: Readonly<Record<Dimension, AutoMovieModelUnit>>,
  bands: Readonly<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>,
  sizes: Readonly<Partial<Record<Dimension, PartMeasure>>>,
  build: (size: Readonly<Record<Dimension, PartMeasure>>) => IAutoMoviePartAssembly,
): IAutoMoviePartAssembly {
  const names = Object.keys(bands) as Dimension[];
  const fixed: Record<string, number> = {};
  const bindings: Record<string, IAutoMovieModelDeclaration.IExpression<string>> = {};
  for (const name of names) {
    const size: PartMeasure | undefined = sizes[name];
    if (typeof size === "number") fixed[name] = size;
    else if (size !== undefined) bindings[name] = size;
  }
  return passedOn(
    build(
      Object.fromEntries(names.map((name) => [name, { dimension: name }])) as unknown as Readonly<
        Record<Dimension, PartMeasure>
      >,
    ),
    { draw: { family, units, bands, fixed, unseeded: "midpoint" }, bindings },
  );
}
