import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { ITimed } from "./ITimed";

/**
 * Mass, inertia, and momentum conservation checks across body replacements are excluded from
 * pure kinematic animation.
 */
export function tellReplaced(
  _timed: Pick<ITimed, "passes" | "staging">,
  _change: number,
  _before: readonly IAutoMovieResolvedPose.IBody[],
  _unknown: readonly string[],
  _after: {
    readonly actions: readonly AutoMovieKinematicsTreeSweep.IAction[];
    readonly inertias: readonly AutoMovieKinematicsTreeSweep.IInertia[];
  } | null,
): void {
  // Pure animation performs zero mass/inertia/momentum parting comparisons.
}
