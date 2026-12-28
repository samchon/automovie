import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "./PartMeasure";
import { passedOn } from "./passedOn";

/**
 * Declare each size of a thing once by its name, and let its family decide what the author leaves
 * open.
 *
 * A stated number is the size, and a stated relation is bound to it. A size that has a law follows
 * the others by it, and one that has a published range is drawn from it. The seed is that of the
 * use of the part, and without one a range gives its middle.
 *
 * @param draw The family with the unit of every size, and its ranges, laws, limits, choices and
 *   constraints.
 * @param sizes What the author states and the reference gives. A name that is `undefined` is not
 *   stated.
 * @param build The part from the names of its sizes.
 * @param awaited Sizes that the use of the part has to give where nothing states them.
 */
export function declareDrawnPart<Dimension extends string>(
  draw: Pick<
    IAutoMovieModelDraw<Dimension>,
    "family" | "units" | "bands" | "limits" | "choices" | "laws" | "constraints"
  >,
  sizes: Readonly<Partial<Record<Dimension, PartMeasure>>>,
  build: (size: Readonly<Record<Dimension, PartMeasure>>) => IAutoMoviePartAssembly,
  awaited: readonly Dimension[] = [],
): IAutoMoviePartAssembly {
  const names = Object.keys(draw.units) as Dimension[];
  const fixed: Partial<Record<Dimension, number>> = {};
  const bindings: Record<string, IAutoMovieModelDeclaration.IExpression<string>> = {};
  for (const name of awaited) bindings[name] = { dimension: name };
  for (const name of names) {
    const size: PartMeasure | undefined = sizes[name];
    if (size === undefined) continue;
    if (typeof size === "number") {
      fixed[name] = size;
      delete bindings[name];
    } else bindings[name] = size;
  }
  return passedOn(
    build(
      Object.fromEntries(names.map((name) => [name, { dimension: name }])) as unknown as Readonly<
        Record<Dimension, PartMeasure>
      >,
    ),
    { draw: { ...draw, fixed, unseeded: "midpoint" }, bindings },
  );
}
