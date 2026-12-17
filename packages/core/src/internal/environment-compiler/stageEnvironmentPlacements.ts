import type {
  IAutoMovieModel,
  IAutoMoviePropSpec,
  IAutoMovieStageSetPiece,
} from "@automovie/interface";

import type { IEnvironmentPlacement } from "./IEnvironmentPlacement";

/**
 * Give the placed models their published ids.
 *
 * Placements of one model object publish it once, under the node of the first. A
 * prop owns its model, because a prop's record and its node are one to one.
 *
 * @param placements Every placement of the environment in entry order.
 */
export function stageEnvironmentPlacements(
  placements: readonly IEnvironmentPlacement[],
): {
  models: IAutoMovieModel[];
  set: IAutoMovieStageSetPiece[];
  props: IAutoMoviePropSpec[];
} {
  const models: IAutoMovieModel[] = [];
  const set: IAutoMovieStageSetPiece[] = [];
  const props: IAutoMoviePropSpec[] = [];
  const shared: Map<IAutoMovieModel, string> = new Map();
  for (const { node, model, frame, prop } of placements) {
    let id: string | undefined =
      prop === undefined ? shared.get(model) : undefined;
    if (id === undefined) {
      id = node;
      const named: IAutoMovieModel = { ...model, id };
      models.push(named);
      if (prop === undefined) shared.set(model, id);
      else props.push({ ...prop, node, model: named });
    }
    set.push({
      node,
      model: id,
      position: frame.translation,
      rotation: frame.rotation,
    });
  }
  return { models, set, props };
}
