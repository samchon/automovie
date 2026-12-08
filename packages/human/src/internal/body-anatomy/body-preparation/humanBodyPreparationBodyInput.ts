import type {
  IAutoMovieHumanBodyLane,
  IAutoMovieHumanBodySources,
} from "@automovie/interface";

import { humanBodyLaneInterimOf } from "../body-lane-interim/humanBodyLaneInterimOf";

/** Prepare the same lazy original factories, without evaluating unrelated siblings. */
export function humanBodyPreparationBodyInput(
  context: IAutoMovieHumanBodySources.IOriginal,
): IAutoMovieHumanBodyLane.IInput {
  if (context.body !== undefined) return context.body;
  return humanBodyLaneInterimOf({
    params: context.params,
    solution: context.trunkSolution(),
    scale: context.limbs.legs.scale,
    stature: context.stature,
    crotch: context.limbs.crotch,
    trunk: context.trunkInputs,
    neckConnection: context.neckBoundary().connection,
    sources: context.limbSources(),
    frame: context.frame,
  });
}
