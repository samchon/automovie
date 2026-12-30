import type {
  IAutoMovieHeightRule,
  IAutoMoviePopulationLayoutGrid,
  IAutoMoviePopulationLayoutPath,
  IAutoMoviePopulationLayoutScatter,
} from "@automovie/interface";

import type { IPopulationCourse } from "./IPopulationCourse";
import type { preparePopulationFrame } from "./preparePopulationFrame";
import type { strewPlace } from "./strewPlace";
import type { prepareScatter } from "./prepareScatter";

/**
 * Request-scoped prepared layout tables shared across admission, grounding,
 * chunk summary, hero slot reading, and reform slot preparation within one call.
 */
export interface IPopulationPreparedLayouts {
  /** Repeated scatter blocks may use a single ground rule. */
  readonly height: (rule: IAutoMovieHeightRule) => (x: number, z: number) => number;
  /** A placement and every block within it use one population frame. */
  readonly frame?: ReturnType<typeof preparePopulationFrame>;
  /** Admission, placement and heading need the same path in that frame. */
  readonly course?: (along: IAutoMoviePopulationLayoutPath["along"]) => IPopulationCourse | null;
  /** One outline per grid, with its permitted base layer in declared order. */
  readonly grid: (layout: IAutoMoviePopulationLayoutGrid) => readonly number[] | null;
  /** Each region is triangulated only when a layout needs it. */
  readonly region: (layout: IAutoMoviePopulationLayoutScatter) => ReturnType<typeof strewPlace>;
  /** Crowding and placement consume the same seeded prefix. */
  readonly scatter: (
    layout: IAutoMoviePopulationLayoutScatter,
    seed: number,
  ) => ReturnType<typeof prepareScatter>;
}
