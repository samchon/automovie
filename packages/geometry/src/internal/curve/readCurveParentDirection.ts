import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveHierarchyFrame64,
} from "@automovie/interface";

import { restoreCurveTransform } from "./restoreCurveTransform";
import { scaleCurveTransform } from "./scaleCurveTransform";

/**
 * Rotate a bone-frame direction into the world.
 *
 * Throws for an unknown bone or a result outside binary64.
 */
export function readCurveParentDirection(
  frames: Map<string, IAutoMovieCurveHierarchyFrame64>,
  bone: string,
  vector: Readonly<AutoMovieVector3Tuple>,
): Readonly<AutoMovieVector3Tuple> {
  const frame: IAutoMovieCurveHierarchyFrame64 | undefined =
    frames.get(bone);
  if (frame === undefined) throw new Error("Unknown bone");
  const r = frame.rotation;
  const [vx, vy, vz] = vector;
  const scale: number = scaleCurveTransform(
    Math.max(Math.abs(vx), Math.abs(vy), Math.abs(vz)),
  );
  const x: number = vx * scale;
  const y: number = vy * scale;
  const z: number = vz * scale;
  return restoreCurveTransform(
    r[0][0] * x + r[0][1] * y + r[0][2] * z,
    r[1][0] * x + r[1][1] * y + r[1][2] * z,
    r[2][0] * x + r[2][1] * y + r[2][2] * z,
    scale,
    "Transformed curve direction must remain finite",
  );
}
