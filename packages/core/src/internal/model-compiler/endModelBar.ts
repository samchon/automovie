import type { IAutoMovieModelAnchor, IAutoMovieVector3 } from "@automovie/interface";

import { addScaled } from "../vectors/vector3/addScaled";
import { subtract } from "../vectors/vector3/subtract";
import type { IModelContext } from "./IModelContext";
import { placeModelAnchor } from "./placeModelAnchor";

/**
 * Both ends of a part that runs between two anchors, in the model.
 *
 * A bar of a scaled chain keeps its start and direction and takes the chain's
 * factor of its stated length, so its far end is not the stated anchor.
 *
 * @param id The part, by which the context keeps its chain's factor.
 */
export function endModelBar(
  context: IModelContext,
  id: string,
  shape: { from: IAutoMovieModelAnchor; to: IAutoMovieModelAnchor },
): readonly [IAutoMovieVector3, IAutoMovieVector3] {
  const from: IAutoMovieVector3 = placeModelAnchor(context, shape.from).position;
  const to: IAutoMovieVector3 = placeModelAnchor(context, shape.to).position;
  const factor: number | undefined = context.scales.get(id);
  return [
    from,
    factor === undefined ? to : addScaled(from, subtract(to, from), factor),
  ];
}
