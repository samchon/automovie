import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IPasses } from "../leg-solving/IPasses";
import { sweepMassValues } from "./sweepMassValues";

/**
 * Tell the mass of each posed body and how its freedoms move it, in the order of the bodies.
 *
 * No answer depends on how the bodies move, so one of them serves every speed at that pose.
 *
 * The bound sweep takes the masses that the request has weighed. Its warnings about assumed masses
 * are left out here, because they do not hang on the pose. `findMassGroups` and `impactBody` tell
 * them once for each body.
 */
export function sweepMasses(
  passes: Pick<IPasses, "sweepTree">,
  staging: IAutoMovieResolvedStaging,
  bodies: readonly IAutoMovieResolvedPose.IBody[],
): IAutoMovieStagingResult<readonly AutoMovieKinematicsTreeSweep.IMass[]> {
  return sweepMassValues(passes, staging, bodies, true, (one) => one.mass!);
}
