import type { IAutoMovieStagingCycleMoment } from "./IAutoMovieStagingCycleMoment";
import type { IAutoMovieStagingCyclePasses } from "./IAutoMovieStagingCyclePasses";

/** What ends a cycle. */
export type IAutoMovieStagingCycleEnd =
  | IAutoMovieStagingCyclePasses
  | IAutoMovieStagingCycleMoment;
