import type {
  IAutoMoviePopulationDesign,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { positiveInteger } from "./positiveInteger";
import { validateLayout } from "./validateLayout";
import { validateVariation } from "./validateVariation";

export function validateSet(
  set: IAutoMoviePopulationDesign,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  positiveInteger(
    set.count,
    `${path}.count`,
    "population slot count",
    collector,
  );
  if (set.variation !== undefined)
    validateVariation(set.variation, `${path}.variation`, collector);
  if (set.blocks === undefined || set.blocks.length === 0)
    return validateLayout(set.layout, set.count, `${path}.layout`, collector);
  set.blocks.forEach(({ layout, count }, index): void => {
    positiveInteger(
      count,
      `${path}.blocks[${index}].count`,
      "population block count",
      collector,
    );
    validateLayout(layout, count, `${path}.blocks[${index}].layout`, collector);
  });
}
