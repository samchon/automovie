import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieCurveHierarchyFrame64,
} from "@automovie/interface";

import { restoreCurveTransform } from "./restoreCurveTransform";
import { scaleCurveTransform } from "./scaleCurveTransform";

/**
 * Carry a world point into a bone's frame by the transposed rotation.
 *
 * Throws for an unknown bone or a result outside binary64.
 */
export function readInverseCurveParentPoint(
  frames: Map<string, IAutoMovieCurveHierarchyFrame64>,
  bone: string,
  point: Readonly<AutoMovieVector3Tuple>,
): Readonly<AutoMovieVector3Tuple> {
  const frame: IAutoMovieCurveHierarchyFrame64 | undefined =
    frames.get(bone);
  if (frame === undefined) throw new Error("Unknown bone");
  const r: AutoMovieMatrix3Tuple.ReadonlyRows = frame.rotation;
  const [px, py, pz] = point;
  const [tx, ty, tz] = frame.translationMm;
  const scale: number = scaleCurveTransform(
    Math.max(
      Math.abs(px), Math.abs(py), Math.abs(pz),
      Math.abs(tx), Math.abs(ty), Math.abs(tz),
    ),
  );
  const x: number = px * scale - tx * scale;
  const y: number = py * scale - ty * scale;
  const z: number = pz * scale - tz * scale;
  return restoreCurveTransform(
    r[0][0] * x + r[1][0] * y + r[2][0] * z,
    r[0][1] * x + r[1][1] * y + r[2][1] * z,
    r[0][2] * x + r[1][2] * y + r[2][2] * z,
    scale,
    "Transformed curve point must remain finite",
  );
}
