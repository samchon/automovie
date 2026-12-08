import type {
  IAutoMovieInstanceSetDesign,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { positiveInteger } from "./positiveInteger";
import { validateLayout } from "./validateLayout";
import { validateVariation } from "./validateVariation";

export function validateSet(
  set: IAutoMovieInstanceSetDesign,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  positiveInteger(
    set.count,
    `${path}.count`,
    "population slot count",
    collector,
  );
  validateVariation(set.variation, `${path}.variation`, collector);
  validateLayout(set, `${path}.layout`, collector);
}
