import { HUMAN_MOUTH_CLOSED } from "../../head/mouth/HUMAN_MOUTH_CLOSED";
import { sealHumanLips } from "./sealHumanLips";

/** Reserve clearance where opposing triangles span different stations along the rim. */
export function sealHumanMeshLips(
  mouth: Parameters<typeof sealHumanLips>[0],
  positions: Float64Array,
): void {
  // An isolated sagittal section has one contact height. No chord
  // interpolates between stations, so its two walls can close directly.
  for (let i = 5; i < positions.length; i += 3)
    if (positions[i] !== positions[2])
      return sealHumanLips(mouth, positions, HUMAN_MOUTH_CLOSED);
  sealHumanLips(mouth, positions);
}
