import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_TOLERANCE";

/*
 * The chords an arc of the blend is measured on: a probe at most `R` from the
 * shoulder, the farthest probe's distance from it on the straight rest arm,
 * turning at most half a turn traces at most `πR`, and `N` equal chords of it
 * fall short by at most `π³R / (24 N²)`; that shortfall is held within the
 * trajectory model's tolerance (a millimetre), so `N = ⌈π √(πR / (24 ·
 * tol))⌉`.
 */
export function humanArmObservationArcSamples(
  shoulder: IAutoMovieVector3,
  probes: readonly IAutoMovieVector3[],
): number {
  const reach: number = Math.max(
    ...probes.map((probe: IAutoMovieVector3): number =>
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(probe, shoulder),
      ),
    ),
  );
  const tolerance: number = HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000;
  return Math.ceil(Math.PI * Math.sqrt((Math.PI * reach) / (24 * tolerance)));
}
