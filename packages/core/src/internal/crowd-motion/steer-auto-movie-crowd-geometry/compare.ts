import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IAgent as ISteerAutoMovieCrowdGeometryAgent } from "./IAgent";
import { finalGoal as steerAutoMovieCrowdGeometryFinalGoal } from "./finalGoal";

/**
 * Agents ordered by their own data: the canonical order the pass integrates
 * in, so the order given changes nothing.
 */
export function compare(
  a: ISteerAutoMovieCrowdGeometryAgent,
  b: ISteerAutoMovieCrowdGeometryAgent,
): number {
  const ga: IAutoMovieVector3 = steerAutoMovieCrowdGeometryFinalGoal(a);
  const gb: IAutoMovieVector3 = steerAutoMovieCrowdGeometryFinalGoal(b);
  return (
    a.at.x - b.at.x ||
    a.at.z - b.at.z ||
    a.start - b.start ||
    a.speed - b.speed ||
    a.radius - b.radius ||
    (a.herding ?? 0) - (b.herding ?? 0) ||
    ga.x - gb.x ||
    ga.z - gb.z
  );
}
