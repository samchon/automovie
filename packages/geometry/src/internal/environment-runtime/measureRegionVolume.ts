import { dot } from "../vectors/vector3";
import type { IRoomFace } from "./IRoomFace";
import { measureFaceArea3d } from "./measureFaceArea3d";

/**
 * Compute enclosed volume (m³) and total interior surface area (m²) from a set
 * of inward-facing room faces using the Gauss divergence theorem.
 *
 * Each face normal points INTO the room, so outward normal is `-face.normal`,
 * giving `V = -(1/3) * sum(area(f) * dot(f.outline[0], f.normal))`.
 */
export function measureRegionVolume(
  faces: readonly IRoomFace[],
): {
  readonly volumeCubicMeters: number;
  readonly surfaceSquareMeters: number;
} {
  let volume: number = 0;
  let surface: number = 0;
  for (const face of faces) {
    if (face.outline.length < 3) continue;
    let netArea: number = measureFaceArea3d(face.outline, face.normal);
    for (const hole of face.holes) {
      netArea += measureFaceArea3d(hole, face.normal);
    }
    if (netArea <= 0) continue;
    surface += netArea;
    volume -= (netArea * dot(face.outline[0]!, face.normal)) / 3;
  }
  return {
    volumeCubicMeters: volume > 0 ? volume : 0,
    surfaceSquareMeters: surface,
  };
}
