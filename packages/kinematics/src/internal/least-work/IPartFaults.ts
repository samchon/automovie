import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { ICubicEvidence } from "./ICubicEvidence";
import type { IFaults } from "./IFaults";
import type { ISampled } from "./ISampled";

/** The answer to one requirement over one part of its time, which nothing beside that part changes. */
export interface IPartFaults
  extends IAutoMovieMotionInterval, Pick<IFaults, "faults" | "missing"> {
  /** The extrema proved for a joint limit over this part. */
  readonly range?: ICubicEvidence;

  /** Passing gaps of a non-rolling relation or a balance without a proof between readings, in seconds. */
  readonly unproved?: readonly IAutoMovieMotionInterval[];

  /** What was read of a held place where nothing is missed, since how far it slips shows over all parts together. */
  readonly positions?: readonly ISampled[];
}
