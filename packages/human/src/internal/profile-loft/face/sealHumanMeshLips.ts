import { HUMAN_MOUTH_CLOSED } from "../../head/mouth/HUMAN_MOUTH_CLOSED";
import { sealHumanLips } from "./sealHumanLips";

/** Reserve clearance where opposing triangles span different stations along the rim. */
export function sealHumanMeshLips(
  mouth: Parameters<typeof sealHumanLips>[0],
  positions: Float64Array,
): void {
  sealHumanLips(mouth, positions, HUMAN_MOUTH_CLOSED);
}
