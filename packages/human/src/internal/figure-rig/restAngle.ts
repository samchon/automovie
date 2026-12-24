import type { ClinicalAxis } from "../humanoid-rom/ClinicalAxis";
import { HUMANOID_REST_FRAMES } from "../humanoid-rom/HUMANOID_REST_FRAMES";

/** Degrees by which the T-pose is turned about an axis where its clinical value is 0. */
export function restAngle(
  bone: string,
  name: ClinicalAxis,
): number {
  const { sign = 1, neutral = 0 } = HUMANOID_REST_FRAMES[bone]?.[name] ?? {};
  return (0 - neutral) / sign;
}
