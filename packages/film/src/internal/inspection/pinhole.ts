import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieInspectionCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuse } from "../diagnostics/refuse";

// three.js 7817146e973c Matrix4.js:1142–1184 and COLMAP f2b7f77805e3
// sensor/models/jacobian.h:161–182. Convert from right/up/back to right/down/forward.
/**
 * @reference [three.js](https://github.com/mrdoob/three.js): the projection of a camera
 * @reference [COLMAP](https://github.com/colmap/colmap): the pinhole and its derivative
 */
export function pinhole(
  input: IAutoMovieInspectionCamera.IProjectionIdentity,
): ReturnType<IAutoMovieCompilerFilm["pinhole"]> {
  const { width, height, worldToView: v, viewToClip: p } = input;
  function fail(): ReturnType<typeof refuse> {
    return refuse(
      "film.pinhole",
      "optics",
      ["projection"],
      input,
      "A finite rigid perspective camera",
      "The applied matrices cannot be represented by a pinhole.",
      "Supply the actual perspective view and raster.",
    );
  }
  if (
    Number.isSafeInteger(width) && width > 0 && Number.isSafeInteger(height) && height > 0 &&
    v.length === 16 && p.length === 16 &&
    p[0]! > 0 && p[5]! > 0 && p[11] === -1 && p[14] !== 0 && v[15] === 1 &&
    ![1, 2, 3, 4, 6, 7, 12, 13, 15].some((i: number): boolean => p[i] !== 0) &&
    ![3, 7, 11].some((i: number): boolean => v[i] !== 0)
  ) {
    // Structural perspective matrix preconditions hold.
  } else return fail();
  function column(i: number): IAutoMovieVector3 {
    return { x: v[i]!, y: -v[i + 1]!, z: -v[i + 2]! };
  }
  const x: IAutoMovieVector3 = column(0);
  const y: IAutoMovieVector3 = column(4);
  const z: IAutoMovieVector3 = column(8);
  // Eigen 0688b92c9ce4 Dot.h:610–618, NumTraits.h:296–300. COLMAP
  // f2b7f77805e3 matrix_test.cc:14–26 checks orthogonality and handedness.
  const precision: number = 1e-12;
  const basis: IAutoMovieVector3[] = [x, y, z];
  for (const [i, axis] of basis.entries()) {
    const norm: number = AutoMovieGeometryVector3.dot(axis, axis);
    if (!(Math.abs(norm - 1) <= precision * Math.min(1, norm))) return fail();
    for (let j: number = 0; j < i; ++j)
      if (
        !(Math.abs(AutoMovieGeometryVector3.dot(axis, basis[j]!)) <=
        precision)
      )
        return fail();
  }
  if (
    !(AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.cross(x, y), z) >
    0)
  )
    return fail();
  const fx: number = width * (p[0]! / 2);
  const fy: number = height * (p[5]! / 2);
  const cx: number = width * ((1 - p[8]!) / 2);
  const cy: number = height * ((1 + p[9]!) / 2);
  // Reject own-arithmetic overflow on computed pinhole focal lengths and principal point.
  if (
    fx > 0 && fx < Infinity &&
    fy > 0 && fy < Infinity &&
    Math.abs(cx) < Infinity &&
    Math.abs(cy) < Infinity
  )
    return { success: true, value: { fx, fy, cx, cy, translation: column(12),
      rotation: AutoMovieGeometryMath.quaternionFromBasis(x, y, z) } };
  return fail();
}
