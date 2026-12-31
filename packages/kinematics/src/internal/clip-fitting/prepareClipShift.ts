import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { IClipFrame } from "./IClipFrame";
import type { IClipLink } from "./IClipLink";

/** Prepare to read how far a recorded link stands from where its parent would carry it, in the world of the recording. */
export function prepareClipShift(
  links: readonly IClipLink[],
  compared: IClipFrame,
  link: number,
): (frame: IClipFrame) => IAutoMovieVector3 {
  const { parent } = links[link]!;
  const own: IAutoMovieVector3 = vectorAt(compared.places, 3 * link);
  if (parent < 0) return (frame) => AutoMovieGeometryVector3.subtract(vectorAt(frame.places, 3 * link), own);
  const start: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(own, vectorAt(compared.places, 3 * parent));
  const back: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(quaternionAt(compared.turns, 4 * parent));
  return (frame) => AutoMovieGeometryVector3.subtract(
    AutoMovieGeometryVector3.subtract(vectorAt(frame.places, 3 * link), vectorAt(frame.places, 3 * parent)),
    AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.multiply(quaternionAt(frame.turns, 4 * parent), back), start),
  );
}
