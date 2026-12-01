import {
  IAutoMovieBeatEndActorState,
  IAutoMovieBeatEndState,
} from "@automovie/interface";
import type { IAutoMovieStagedSetSuccess } from "@automovie/interface";
import type { IPriorActors } from "./IPriorActors";

/*
 * Carry the prior facts at the opening, except static pins released by an
 * explicitly suspended support.
 */
export function resumeOpeningSnapshot(
  opening: IAutoMovieBeatEndState,
  prior: IPriorActors | null,
  supports: IAutoMovieStagedSetSuccess["supports"],
): IAutoMovieBeatEndState {
  if (prior === null) return opening;
  const suspended: Set<string> = new Set(
    (supports ?? []).flatMap(
      (support: NonNullable<typeof supports>[number]): string[] =>
        support.windows[0]!.surfaces.length === 0 ? [support.node] : [],
    ),
  );
  return {
    ...opening,
    actors: opening.actors.map(
      (actor: IAutoMovieBeatEndActorState): IAutoMovieBeatEndActorState => {
        const state: IAutoMovieBeatEndActorState | undefined = prior.get(
          actor.node,
        );
        return state === undefined
          ? actor
          : {
              ...actor,
              gaitPhase: state.gaitPhase,
              gaitPeriod: state.gaitPeriod,
              rootVelocity: structuredClone(state.rootVelocity),
              footPlants: suspended.has(actor.node)
                ? actor.footPlants
                : structuredClone(state.footPlants),
              mount: structuredClone(state.mount),
            };
      },
    ),
  };
}
