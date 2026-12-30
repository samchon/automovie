import type { IAutoMovieVector3 } from "@automovie/interface";

import { roundDyadicQuotient } from "../../binary64/binary64Operations/roundDyadicQuotient";
import { exactOrient3dBigInt } from "../../binary64/exactOrient3dBigInt";
import { orient3dFilterScalars } from "../../binary64/orient3dFilterScalars";

/**
 * A tetrahedron's signed volume times six: positive when its fourth point
 * lies on the side the first three's right-hand normal faces.
 * Parameter points: The points.
 * Parameter t: The tetrahedron.
 * Returns: Cubic metres times six.
 */
export function delaunayVolumeImplementation(
  points: readonly IAutoMovieVector3[],
  t: readonly [number, number, number, number],
): number {
  const a: IAutoMovieVector3 = points[t[0]]!;
  const b: IAutoMovieVector3 = points[t[1]]!;
  const c: IAutoMovieVector3 = points[t[2]]!;
  const d: IAutoMovieVector3 = points[t[3]]!;
  const { x: ax, y: ay, z: az } = a;
  const { x: bx, y: by, z: bz } = b;
  const { x: cx, y: cy, z: cz } = c;
  const { x: dx, y: dy, z: dz } = d;
  const volume: number = orient3dFilterScalars(
    bx, by, bz, cx, cy, cz, dx, dy, dz, ax, ay, az,
  );
  if (volume !== 0) return volume;

  // An orientation sign alone cannot supply the magnitude of a cancelled volume.
  const { det, exponent } = exactOrient3dBigInt(
    bx, by, bz, cx, cy, cz, dx, dy, dz, ax, ay, az,
  );
  const magnitude: number = roundDyadicQuotient(
    { significand: det < 0n ? -det : det, exponent },
    { significand: 1n, exponent: 0 },
  );
  return det < 0n ? -magnitude : magnitude;
}
