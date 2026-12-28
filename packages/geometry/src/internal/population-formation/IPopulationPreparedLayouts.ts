import type {
  IAutoMoviePopulationLayoutGrid,
  IAutoMoviePopulationLayoutScatter,
} from "@automovie/interface";

import type { prepareScatter } from "./prepareScatter";

/**
 * Request-scoped prepared layout tables shared across admission, grounding,
 * chunk summary, and hero slot reading within one population compilation.
 */
export interface IPopulationPreparedLayouts {
  readonly scatters: Map<
    IAutoMoviePopulationLayoutScatter,
    {
      readonly seed: number;
      readonly scatter: ReturnType<typeof prepareScatter>;
    }
  >;
  readonly grids: Map<IAutoMoviePopulationLayoutGrid, number[] | null>;
}
