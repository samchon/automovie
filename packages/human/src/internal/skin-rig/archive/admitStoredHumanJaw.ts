import type { IAutoMovieHumanPreparedSkinJaw } from "@automovie/interface";

import { humanJawCircleDistance } from "../humanJawCircleDistance";

/** JSON numeric tokens can overflow even in a correctly hashed local archive. */
export function admitStoredHumanJaw(jaw: IAutoMovieHumanPreparedSkinJaw): void {
  if (jaw?.type !== "chord" && jaw?.type !== "central-edge-ruler-v2")
    throw new Error("Unsupported prepared jaw measurement protocol");
  if (!(Number.isFinite(jaw.reach) && jaw.reach > 0 &&
        Number.isFinite(jaw.protrusion) && jaw.protrusion >= 0 &&
        Number.isFinite(jaw.lateral) && jaw.lateral >= 0))
    throw new Error("Invalid jaw measurement distances");
  if (jaw.type === "chord") return;
  if (!(typeof jaw.observation === "string" && jaw.observation.trim().length > 0 &&
        (jaw.source === "measured" || jaw.source === "estimated") &&
        Number.isFinite(jaw.maximum) && jaw.maximum >= 5 && jaw.maximum <= 90 &&
        Number.isFinite(jaw.neutral) && jaw.neutral >= 0 && jaw.neutral < jaw.maximum &&
        Number.isFinite(jaw.left) && jaw.left >= 0 && jaw.left <= 25 &&
        Number.isFinite(jaw.right) && jaw.right >= 0 && jaw.right <= 25 &&
        (jaw.left === 0) === (jaw.right === 0) &&
        Math.max(jaw.left, jaw.right) === jaw.lateral &&
        Number.isFinite(jaw.travel) && jaw.travel > 0 &&
        Number.isFinite(jaw.phase) && Math.abs(jaw.phase) < Math.PI &&
        Number.isFinite(jaw.minimumDistance) && jaw.minimumDistance >= 0 &&
        Number.isFinite(jaw.diameter) && jaw.diameter > 0 &&
        Number.isFinite(jaw.flexionLimit) && jaw.flexionLimit > 0 && jaw.flexionLimit < 180))
    throw new Error("Invalid registered jaw measurement");
  const angle: number = jaw.flexionLimit * (Math.PI / 180);
  // Both endpoint lengths are independently derived from the same rotation.
  // Account for binary64 roundoff in the projected radii, atan2 and half-angle.
  const precision: number = 128 *
    Number.EPSILON *
    Math.max(jaw.reach, jaw.diameter, jaw.maximum);
  if (!(angle > jaw.phase && angle - jaw.phase <= Math.PI &&
        Math.abs(humanJawCircleDistance(jaw, 0) - jaw.neutral) <= precision &&
        Math.abs(humanJawCircleDistance(jaw, angle) - jaw.maximum) <= precision &&
        Math.abs(2 * jaw.reach * Math.sin(angle / 2) - jaw.travel) <= precision))
    throw new Error("Inconsistent registered jaw measurement endpoints");
}
