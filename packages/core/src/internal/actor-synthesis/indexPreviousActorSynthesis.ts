import type {
  IAutoMovieBeatEndActorState,
  IAutoMovieBeatEndState,
} from "@automovie/interface";

/** Index prior rows by node, with a later row winning a duplicate. */
export function indexPreviousActorSynthesis(
  previous: IAutoMovieBeatEndState | null | undefined,
): ReadonlyMap<string, IAutoMovieBeatEndActorState> | undefined {
  if (previous === null || previous === undefined) return undefined;
  const actors: Map<string, IAutoMovieBeatEndActorState> = new Map();
  previous.actors.forEach((actor) => actors.set(actor.node, actor));
  return actors;
}
