import { AutoMovieGeometryConstructionViews } from "@automovie/geometry";
import type {
  IAutoMovieConstructionView,
  IAutoMovieHumanHeadTree,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanResultReason } from "../../result/humanResultReason";
import { humanHeadTreeView } from "./humanHeadTreeView";

/**
 * Evaluate an explicit metre declaration for fixed-chart caliper bases and
 * independent eye studies. Production parts instead use leaf() and their
 * actual source context, preserving arbitrary source callbacks.
 */
export function humanHeadTreeSource(
  part: IAutoMovieViewPart,
): IAutoMovieHumanHeadTree.ISourceResult {
  const declaration: IAutoMovieConstructionView = humanHeadTreeView(part);
  const evaluated = AutoMovieGeometryConstructionViews.part(declaration);
  if (!evaluated.success)
    throw new Error(`Head source ${part.name}: ${humanResultReason(evaluated)}`);
  return { part: evaluated.value, view: declaration };
}
