import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieCompilerFilm, IAutoMovieInspectionCamera, IAutoMovieVector3 } from "@automovie/interface";

import { refuse } from "../diagnostics/refuse";

// three.js 7817146e973c Matrix4.js:1142–1184 and COLMAP f2b7f77805e3
// sensor/models/jacobian.h:161–182. Convert from right/up/back to right/down/forward.
export function pinhole(input: IAutoMovieInspectionCamera.IProjectionIdentity): ReturnType<IAutoMovieCompilerFilm["pinhole"]> {
  const { width, height, worldToView: v, viewToClip: p } = input;
  function fail(): ReturnType<typeof refuse> {
    return refuse("film.pinhole", "optics", ["projection"], input, "A finite rigid perspective camera",
      "The applied matrices cannot be represented by a pinhole.", "Supply the actual perspective view and raster.");
  }
  if (!(Number.isSafeInteger(width) && width > 0 && Number.isSafeInteger(height) && height > 0 &&
    v.length === 16 && p.length === 16 && v.every(Number.isFinite) && p.every(Number.isFinite) &&
    p[0]! > 0 && p[5]! > 0 && p[11] === -1 && p[14] !== 0 && v[15] === 1) ||
    [1, 2, 3, 4, 6, 7, 12, 13, 15].some((i: number): boolean => p[i] !== 0) ||
    [3, 7, 11].some((i: number): boolean => v[i] !== 0)) return fail();
  function column(i: number): IAutoMovieVector3 {
    return { x: v[i]!, y: -v[i + 1]!, z: -v[i + 2]! };
  }
  const x: IAutoMovieVector3 = column(0);
  const y: IAutoMovieVector3 = column(4);
  const z: IAutoMovieVector3 = column(8);
  if (!(AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.cross(x, y), z) > 0)) return fail();
  const fx: number = width * (p[0]! / 2);
  const fy: number = height * (p[5]! / 2);
  const cx: number = width * ((1 - p[8]!) / 2);
  const cy: number = height * ((1 + p[9]!) / 2);
  if (![fx, fy, cx, cy].every(Number.isFinite) || !(fx > 0 && fy > 0)) return fail();
  return { success: true, value: { fx, fy, cx, cy, translation: column(12),
    rotation: AutoMovieGeometryMath.quaternionFromBasis(x, y, z) } };
}
