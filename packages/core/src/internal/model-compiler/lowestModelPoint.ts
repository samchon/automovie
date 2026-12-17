import type { IModelContext } from "./IModelContext";
import { placeModelAnchor } from "./placeModelAnchor";

/** The height of a placed part's lowest point in the model, metres. */
export function lowestModelPoint(context: IModelContext, part: string): number {
  return placeModelAnchor(context, {
    part,
    farthest: { x: 0, y: -1, z: 0 },
  }).position.y;
}
