import type { IAutoMovieEnvironmentWay } from "@automovie/interface";

import type { AutoMovieArchetypeWayPassage } from "../../../templates/mechanisms/AutoMovieArchetypeWayPassage";

/** Declare one fixed traversal way over an assembly's ordered points and gating joints. */
export function declareWayPassage(input: AutoMovieArchetypeWayPassage.IWay): IAutoMovieEnvironmentWay {
  return {
    id: input.id,
    from: input.from,
    to: input.to,
    points: input.points,
    ...(input.support === undefined ? {} : { support: input.support }),
    ...(input.width === undefined ? {} : { width: input.width }),
    ...(input.height === undefined ? {} : { height: input.height }),
    ...(input.direction === undefined ? {} : { direction: input.direction }),
    ...(input.joints === undefined ? {} : { joints: input.joints }),
  };
}
