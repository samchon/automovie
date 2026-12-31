import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { restoreCurveTransform } from "./restoreCurveTransform";
import { scaleCurveTransform } from "./scaleCurveTransform";

/**
 * Rotate a point by a proper rotation, then add a translation.
 *
 * Throws `refusal` when the result leaves binary64.
 */
export function carryCurvePoint(
  rotation: AutoMovieMatrix3Tuple.ReadonlyRows,
  translation: Readonly<AutoMovieVector3Tuple>,
  point: Readonly<AutoMovieVector3Tuple>,
  refusal: string,
): AutoMovieVector3Tuple {
  const [px, py, pz] = point;
  const [tx, ty, tz] = translation;
  const scale: number = scaleCurveTransform(
    Math.max(
      Math.abs(px), Math.abs(py), Math.abs(pz),
      Math.abs(tx), Math.abs(ty), Math.abs(tz),
    ),
  );
  const x: number = px * scale;
  const y: number = py * scale;
  const z: number = pz * scale;
  const [a, b, c] = rotation;
  return restoreCurveTransform(
    a[0] * x + a[1] * y + a[2] * z + tx * scale,
    b[0] * x + b[1] * y + b[2] * z + ty * scale,
    c[0] * x + c[1] * y + c[2] * z + tz * scale,
    scale,
    refusal,
  );
}
