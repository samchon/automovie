import type {
  IAutoMovieVector3,
} from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";

/** Prepare the turn of an offset about +Y by a heading, with the same bits on every host. */
export function prepareRotateFormationLocalOffset(
  headingDeg: number,
): (offset: IAutoMovieVector3) => IAutoMovieVector3 {
  const radians: number = (headingDeg * Math.PI) / 180;
  const cosine: number = cosBinary64(radians);
  const sine: number = sinBinary64(radians);
  return (offset: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: offset.x * cosine + offset.z * sine,
    y: offset.y,
    z: -offset.x * sine + offset.z * cosine,
  });
}
