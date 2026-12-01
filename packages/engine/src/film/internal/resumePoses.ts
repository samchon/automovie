import type { IAutoMovieStagedSetSuccess } from "@automovie/interface";
import {
  IAutoMovieBeatEndActorState,
  IAutoMovieSceneNode,
} from "@automovie/interface";
import type { IPriorActors } from "./IPriorActors";

/*
 * Carry prior articulation onto the resumed scene's opening frame.
 */
export function resumePoses(
  staged: IAutoMovieStagedSetSuccess,
  prior: IPriorActors | null,
): IAutoMovieStagedSetSuccess {
  if (prior === null) return staged;
  return {
    ...staged,
    scene: {
      ...staged.scene,
      nodes: staged.scene.nodes.map(
        (node: IAutoMovieSceneNode): IAutoMovieSceneNode => {
          const state: IAutoMovieBeatEndActorState | undefined = prior.get(
            node.id,
          );
          return state === undefined
            ? node
            : { ...node, pose: structuredClone(state.pose) };
        },
      ),
    },
  };
}
