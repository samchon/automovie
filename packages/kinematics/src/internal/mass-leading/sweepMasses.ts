import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IPasses } from "../leg-solving/IPasses";

/**
 * Tell the mass of each posed body and how its freedoms move it, in the order of the bodies.
 *
 * No answer depends on how the bodies move, so one of them serves every speed at that pose.
 */
export function sweepMasses(
  passes: Pick<IPasses, "sweepTree">,
  staging: IAutoMovieResolvedStaging,
  bodies: readonly IAutoMovieResolvedPose.IBody[],
): IAutoMovieStagingResult<readonly AutoMovieKinematicsTreeSweep.IMass[]> {
  const masses: AutoMovieKinematicsTreeSweep.IMass[] = [];
  for (const pose of bodies) {
    const swept: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> = passes.sweepTree(
      {
        rig: staging.bodies[pose.body]!.rig,
        pose,
        want: { mass: true },
      },
    );
    if (!swept.success) return swept;
    masses.push(swept.value.mass!);
  }
  return { success: true, value: masses };
}
