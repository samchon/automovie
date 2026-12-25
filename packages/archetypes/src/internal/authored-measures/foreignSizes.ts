import type {
  AutoMovieModelUnit,
  IAutoMovieModelChoice,
} from "@automovie/interface";

import { foreignLimits } from "./foreignLimits";

/**
 * A settled choice by which an object names the sizes of the parts it does not
 * have. A draw takes a size nothing names in silence, and one that only an option
 * not chosen names is reported.
 *
 * @param units The unit of every dimension of the family.
 * @param own The sizes of the parts this object has.
 * @returns The choice, to stand among the draw's own.
 */
export function foreignSizes<D extends string>(
  units: Readonly<Record<D, AutoMovieModelUnit>>,
  own: readonly D[],
): IAutoMovieModelChoice<D> {
  return {
    value: "own",
    options: {
      own: {},
      other: {
        limits: foreignLimits<D>(
          units,
          own,
          Object.keys(units) as D[],
          "Only an object with the part it measures has it.",
        ),
      },
    },
  };
}
