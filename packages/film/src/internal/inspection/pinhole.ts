import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieInspectionCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuse } from "../diagnostics/refuse";

const { UNIT_TOLERANCE } = AutoMovieGeometryRigReadingOperations;

/**
 * Convert a right/up/back perspective view and projection matrix pair into a
 * right/down/forward pinhole identity.
 *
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
    p[1] === 0 && p[2] === 0 && p[3] === 0 && p[4] === 0 &&
    p[6] === 0 && p[7] === 0 && p[12] === 0 && p[13] === 0 && p[15] === 0 &&
    v[3] === 0 && v[7] === 0 && v[11] === 0
  ) {
    // Structural perspective matrix preconditions hold.
  } else return fail();
  function column(i: number): IAutoMovieVector3 {
    return { x: v[i]!, y: -v[i + 1]!, z: -v[i + 2]! };
  }
  const x: IAutoMovieVector3 = column(0);
  const y: IAutoMovieVector3 = column(4);
  const z: IAutoMovieVector3 = column(8);
  // Verify orthonormality and right-handedness of the camera basis using the
  // shared rigid-transform unit tolerance (1e-6, admitting binary32 WebGL view
  // matrices while rejecting shear or non-unit scale).
  const nx: number = AutoMovieGeometryVector3.dot(x, x);
  const ny: number = AutoMovieGeometryVector3.dot(y, y);
  const nz: number = AutoMovieGeometryVector3.dot(z, z);
  if (
    Math.abs(nx - 1) > UNIT_TOLERANCE * Math.min(1, nx) ||
    Math.abs(ny - 1) > UNIT_TOLERANCE * Math.min(1, ny) ||
    Math.abs(nz - 1) > UNIT_TOLERANCE * Math.min(1, nz) ||
    Math.abs(AutoMovieGeometryVector3.dot(x, y)) > UNIT_TOLERANCE ||
    Math.abs(AutoMovieGeometryVector3.dot(x, z)) > UNIT_TOLERANCE ||
    Math.abs(AutoMovieGeometryVector3.dot(y, z)) > UNIT_TOLERANCE
  )
    return fail();
  if (
    AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.cross(x, y), z) <=
    0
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
