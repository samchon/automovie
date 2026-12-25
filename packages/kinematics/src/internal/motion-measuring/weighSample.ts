import type {
  IAutoMovieRigMass,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStagedSamplePresent,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IMeasureOpen } from "./IMeasureOpen";
import { openMeasure } from "./openMeasure";
import { poseOfSample } from "./poseOfSample";

/**
 * The links of every body of a sample, with what their masses give together where it is asked.
 *
 * @param masses The mass of each link of each body, or `null` where nobody asks.
 */
export function weighSample(
  motion: IAutoMovieStagedMotion,
  sample: IAutoMovieStagedSample,
  masses: readonly (readonly IAutoMovieRigMass[])[] | null,
): readonly (AutoMovieKinematicsTreeSweep.ISweep | null)[] | IMeasureOpen {
  const sweeps: (AutoMovieKinematicsTreeSweep.ISweep | null)[] = [];
  for (const [number, body] of sample.bodies.entries()) {
    if (body.type === "absent") sweeps.push(null);
    else if (!masses)
      sweeps.push({ frames: body.frames, velocities: body.velocities, derivatives: null, mass: null });
    else {
      const present: IAutoMovieStagedSamplePresent = body;
      const swept = AutoMovieKinematicsTreeSweep.sweep({
        rig: motion.bodies[number]!.rig,
        pose: poseOfSample(number, present),
        want: { mass: true, velocities: true },
        masses: masses[number]!,
      });
      if (!swept.success) return openMeasure(swept);
      sweeps.push(swept.value);
    }
  }
  return sweeps;
}
