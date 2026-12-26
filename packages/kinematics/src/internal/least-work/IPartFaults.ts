import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IFaults } from "./IFaults";
import type { ISampled } from "./ISampled";

/** The answer to one requirement over one part of its time, which nothing beside that part changes. */
export interface IPartFaults extends IAutoMovieMotionInterval, Pick<IFaults, "faults" | "missing"> {
  /** What was read of a held place where nothing is missed, since how far it slips shows over all parts together. */
  readonly positions?: readonly ISampled[];
}
