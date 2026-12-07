import type {
  IAutoMovieSolveSoftBodyCompliantSweep,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  AutoMovieEngineSoftBody,
} from "../../soft/AutoMovieEngineSoftBody";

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
    moment: AutoMovieEngineSoftBody.ISoftBodyHeldLoadsMoment,
  ) => readonly (IAutoMovieVector3 | undefined)[];
}
