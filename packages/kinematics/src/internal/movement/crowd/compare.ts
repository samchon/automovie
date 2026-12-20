import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IAgent } from "./IAgent";
import { finalGoal } from "./finalGoal";

/**
 * Agents ordered by their own data: the canonical order the pass integrates
 * in, so the order given changes nothing.
 */
export function compare(
  a: IAgent,
  b: IAgent,
): number {
  const ga: IAutoMovieVector3 = finalGoal(a);
  const gb: IAutoMovieVector3 = finalGoal(b);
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
