import type {
  IAutoMovieVector3,
} from "@automovie/interface";

import { writeSineCosine } from "../binary64/binary64Operations";

/** Prepare the turn of an offset about +Y by a heading, with the same bits on every host. */
export function prepareRotateFormationLocalOffset(
  headingDeg: number,
): (offset: IAutoMovieVector3) => IAutoMovieVector3 {
  const product: number = headingDeg * Math.PI;
  const radians: number = Math.abs(product) === Infinity
    ? (headingDeg % 360) * Math.PI / 180
    : product / 180;
  const pair: Float64Array = new Float64Array(2);
  writeSineCosine(radians, pair, 0);
  const sine: number = pair[0]!;
  const cosine: number = pair[1]!;
  return (offset: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: offset.x * cosine + offset.z * sine,
    y: offset.y,
    z: -offset.x * sine + offset.z * cosine,
  });
}
