import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IClipFrame } from "./IClipFrame";
import type { IClipSpot } from "./IClipSpot";
import { clipPlaceAt } from "./clipPlaceAt";
import { clipTurnAt } from "./clipTurnAt";

/** Where a frame on a link of the recording stands in its world. */
export function placeClipSpot(
  { places, turns }: Pick<IClipFrame, "places" | "turns">,
  { link, at }: IClipSpot,
): IAutoMovieRigidTransform {
  if (link < 0) return at;
  return Rigid.prepareCompose({ position: clipPlaceAt(places, 3 * link), rotation: clipTurnAt(turns, 4 * link) })(at);
}
