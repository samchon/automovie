import type { IAutoMovieStagingResult } from "@automovie/interface";

import { AutoMovieKinematicsValueOrder } from "../../services/AutoMovieKinematicsValueOrder";
import { locateFindings } from "../finding-placing/locateFindings";
import type { ITimed } from "./ITimed";

/**
 * Order the poses from which something is kept, so that each finds the values that it needs.
 *
 * It is asked before the first step, because a value may come from a later moment than the
 * movement that uses it. Values that need each other in a ring are opened and told, and every
 * step stands all the same.
 */
export function orderKept({
  staging,
  schedule,
  reads,
}: Pick<ITimed, "staging" | "schedule" | "reads">): IAutoMovieStagingResult<
  readonly AutoMovieKinematicsValueOrder.IStep[],
  readonly AutoMovieKinematicsValueOrder.IStep[]
> {
  return locateFindings(
    staging,
    staging.statements,
    AutoMovieKinematicsValueOrder.order({ staging, schedule, reads }),
  );
}
