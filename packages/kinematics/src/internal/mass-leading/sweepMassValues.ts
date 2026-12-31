import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IPasses } from "../leg-solving/IPasses";

/** Request just the mass quantities a pose needs, in the summation order of the bodies. */
export function sweepMassValues<Value>(
  passes: Pick<IPasses, "sweepTree">,
  staging: IAutoMovieResolvedStaging,
  bodies: readonly IAutoMovieResolvedPose.IBody[],
  mass: true | "centre" | "action" | "inertia" | "actionInertia",
  select: (sweep: AutoMovieKinematicsTreeSweep.ISweep) => Value,
): IAutoMovieStagingResult<readonly Value[]> {
  const values: Value[] = [];
  for (const pose of bodies) {
    const swept: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> = passes.sweepTree({
      rig: staging.bodies[pose.body]!.rig,
      pose,
      want: { mass },
    });
    if (!swept.success) return swept;
    values.push(select(swept.value));
  }
  return { success: true, value: values };
}
