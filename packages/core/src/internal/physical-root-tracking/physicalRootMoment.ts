import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCorePhysicalRootTracking } from "../../physics/solver/AutoMovieCorePhysicalRootTracking";
import { add } from "../vectors/vector3";

/** Sum the trunk's servo moment and each swinging hip's torque on its thigh, world N m. */
export function physicalRootMoment(
  input: AutoMovieCorePhysicalRootTracking.IMomentInput,
): IAutoMovieVector3 {
  return input.swings.reduce(
    (sum: IAutoMovieVector3, hip: IAutoMovieVector3): IAutoMovieVector3 =>
      add(sum, hip),
    input.trunk,
  );
}
