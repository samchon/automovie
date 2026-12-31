import type { IAutoMovieVector3 } from "@automovie/interface";

import { dot } from "../vectors/vector3";
import type { IRoomFace } from "./IRoomFace";
import { measureFaceArea3d } from "./measureFaceArea3d";

/**
 * Compute enclosed volume (m³) and total interior surface area (m²) from a set
 * of inward-facing room faces using the Gauss divergence theorem.
 *
 * Shifts every face vertex by the first valid face vertex before evaluating
 * triple products so rooms far from the world origin avoid catastrophic
 * cancellation. When `options.skipVolume` is `true` (e.g. open-sided rooms),
 * skips volume accumulation and computes only surface area.
 */
export function measureRegionVolume(
  faces: readonly IRoomFace[],
  options?: { readonly skipVolume?: boolean },
): {
  readonly volumeCubicMeters: number;
  readonly surfaceSquareMeters: number;
} {
  const skipVolume: boolean = options?.skipVolume === true;
  // All face pyramids have the same divisor. Apply it once after summing
  // to avoid rounding each third separately at coplanar junctions.
  let tripleVolume: number = 0;
  let correction: number = 0;
  let surface: number = 0;
  let ref: IAutoMovieVector3 | null = null;
  for (const face of faces) {
    if (face.outline.length < 3) continue;
    let netArea: number = Math.abs(measureFaceArea3d(face.outline, face.normal));
    for (const hole of face.holes) {
      netArea -= Math.abs(measureFaceArea3d(hole, face.normal));
    }
    if (netArea <= 0) continue;
    surface += netArea;
    if (skipVolume) continue;
    const p0: IAutoMovieVector3 = face.outline[0]!;
    if (ref === null) ref = p0;
    const contribution = -netArea * dot(
      { x: p0.x - ref.x, y: p0.y - ref.y, z: p0.z - ref.z },
      face.normal,
    ) - correction;
    const next = tripleVolume + contribution;
    correction = (next - tripleVolume) - contribution;
    tripleVolume = next;
  }
  return {
    volumeCubicMeters: tripleVolume > 0 ? tripleVolume / 3 : 0,
    surfaceSquareMeters: surface,
  };
}
