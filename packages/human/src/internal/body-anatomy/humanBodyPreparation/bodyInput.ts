import type { IAutoMovieHumanBodyLane, IAutoMovieHumanBodySources } from "@automovie/interface";
import { AutoMovieHumanBodyLaneInterim } from "../../../generation/AutoMovieHumanBodyLaneInterim";

export function bodyInput(
  context: IAutoMovieHumanBodySources.IOriginal,
): IAutoMovieHumanBodyLane.IInput {
  if (context.body !== undefined) return context.body;
  return AutoMovieHumanBodyLaneInterim.of({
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
