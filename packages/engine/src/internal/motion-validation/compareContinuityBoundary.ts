import type {
  IAutoMovieBeatEndActorState,
  IAutoMovieBeatEndState,
  IAutoMovieContinuityTolerances,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { compareContinuityActor } from "./compareContinuityActor";

/**
 * Index opening actors by node and compare every prior actor or report its
 * absence.
 */
export function compareContinuityBoundary(
  previous: IAutoMovieBeatEndState,
  opening: IAutoMovieBeatEndState,
  root: string,
  tolerances: IAutoMovieContinuityTolerances,
  collector: IAutoMovieViolationCollector,
): void {
  const openingByNode: Map<string, IAutoMovieBeatEndActorState> = new Map(
    opening.actors.map(
      (
        actor: IAutoMovieBeatEndActorState,
      ): [string, IAutoMovieBeatEndActorState] => [actor.node, actor],
    ),
  );
  previous.actors.forEach((prev: IAutoMovieBeatEndActorState): void => {
    const open: IAutoMovieBeatEndActorState | undefined = openingByNode.get(
      prev.node,
    );
    if (open === undefined) {
      collector.warn(
        "physics",
        `${root}.opening.actors`,
        `actor "${prev.node}" ended the previous beat but is absent from the incoming beat's opening: continuity cannot be verified`,
        prev.node,
      );
      return;
    }
    compareContinuityActor(
      prev,
      open,
      `${root}.opening.actors[node=${prev.node}]`,
      tolerances,
      collector,
    );
  });
}
