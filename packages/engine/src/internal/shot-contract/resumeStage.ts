import {
  IAutoMovieBeatEndActorState,
  IAutoMovieStage,
  IAutoMovieStageActor,
} from "@automovie/interface";

import type { IPriorActors } from "./IPriorActors";

/**
 * Resume root placement, facing, and persistent mounts before staging.
 */
export function resumeStage(
  stage: IAutoMovieStage,
  prior: IPriorActors,
): IAutoMovieStage {
  return {
    ...stage,
    actors: stage.actors.map(
      (actor: IAutoMovieStageActor): IAutoMovieStageActor => {
        const state: IAutoMovieBeatEndActorState | undefined = prior.get(
          actor.node,
        );
        return state === undefined
          ? actor
          : {
              ...actor,
              position: structuredClone(state.transform.translation),
              facingDeg:
                (Math.atan2(state.facing.x, state.facing.z) * 180) / Math.PI,
              attach:
                state.mount === null ? undefined : structuredClone(state.mount),
            };
      },
    ),
  };
}
