import { AutoMovieEngineConstructionViews } from "@automovie/engine";
import type { IAutoMovieConstructionView, IAutoMovieHumanHeadTree, IAutoMovieViewPart } from "@automovie/interface";

import { view } from "./view";

export function source(
  part: IAutoMovieViewPart,
): IAutoMovieHumanHeadTree.ISourceResult {
  const declaration: IAutoMovieConstructionView = view(part);
  const evaluated = AutoMovieEngineConstructionViews.part(declaration);
  if (!evaluated.success)
    throw new Error(`Head source ${part.name}: ${evaluated.reason}`);
  return { part: evaluated.value, view: declaration };
}
