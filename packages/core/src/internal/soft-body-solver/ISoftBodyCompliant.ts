import type {
  IAutoMovieSolveSoftBodyCompliantSweep,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  AutoMovieCoreSoftBody,
} from "../../soft/AutoMovieCoreSoftBody";

/**
 * A compliant domain's sweep and the loads read from its multipliers.
 */
export interface ISoftBodyCompliant {
  sweep: (
    moment: Pick<
      IAutoMovieSolveSoftBodyCompliantSweep.IProps,
      "predicted" | "inverseMass" | "lambda"
    >,
  ) => void;
  loads: (
    moment: AutoMovieCoreSoftBody.ISoftBodyHeldLoadsMoment,
  ) => readonly (IAutoMovieVector3 | undefined)[];
}
