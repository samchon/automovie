import type {
  IAutoMovieBuiltPopulation,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { VALIDATE_BUILT_POPULATION_AXES } from "./VALIDATE_BUILT_POPULATION_AXES";
import { ordered } from "./ordered";

export function validatePrototypeBounds(
  bounds: IAutoMovieBuiltPopulation["prototypeBounds"],
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  for (const axis of VALIDATE_BUILT_POPULATION_AXES)
    ordered(
      bounds.min[axis],
      bounds.max[axis],
      `${path}.${axis}`,
      `population prototype ${axis} bounds`,
      collector,
    );
}
