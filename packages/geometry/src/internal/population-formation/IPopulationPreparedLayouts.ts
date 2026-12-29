import type {
  IAutoMoviePopulationLayoutGrid,
  IAutoMoviePopulationLayoutScatter,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { prepareScatter } from "./prepareScatter";

/**
 * Request-scoped prepared layout tables shared across admission, grounding,
 * chunk summary, hero slot reading, and reform slot preparation within one call.
 */
export interface IPopulationPreparedLayouts {
  /** Prepared region sampler per `over` object, including `null` for invalid or zero-area regions. */
  readonly places: Map<
    IAutoMoviePopulationLayoutScatter["over"],
    ((draw: (salt: number) => number) => IAutoMovieVector3) | null
  >;
  /** Prepared region sampler per scatter layout object to avoid re-reading `layout.over`. */
  readonly layoutPlaces: Map<
    IAutoMoviePopulationLayoutScatter,
    ((draw: (salt: number) => number) => IAutoMovieVector3) | null
  >;
  /** Lazy seeded scatter prefix state per scatter layout and effective seed when `apart` is set. */
  readonly scatters: Map<
    IAutoMoviePopulationLayoutScatter,
    Map<number, NonNullable<ReturnType<typeof prepareScatter>>>
  >;
  /** Prepared grid places per grid layout object. */
  readonly grids: Map<IAutoMoviePopulationLayoutGrid, number[] | null>;
}
