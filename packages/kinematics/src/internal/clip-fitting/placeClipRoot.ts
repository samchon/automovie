import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieClipMap, IAutoMovieVector3 } from "@automovie/interface";

import { vectorAt } from "../frame-reading/vectorAt";
import type { IClipFrame } from "./IClipFrame";

/**
 * Where the root of the rig belongs at a sample: the way of the recorded carrier from its compared place, in the lengths
 * of the rig.
 *
 * @param carrier Number of the recorded link that carries the body.
 * @param scale Factor on lengths.
 */
export function placeClipRoot(
  { place }: IAutoMovieClipMap,
  compared: IClipFrame,
  carrier: number,
  scale: number,
  frame: IClipFrame,
): IAutoMovieVector3 {
  const moved: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    vectorAt(frame.places, frame.carrierOnly ? 0 : 3 * carrier),
    vectorAt(compared.places, 3 * carrier),
  );
  return AutoMovieGeometryVector3.addScaled(place.root.position, AutoMovieGeometryQuaternion.rotateVector(place.turn, moved), scale);
}
