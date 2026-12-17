import { HUMAN_CONIC_SECTION_FAIR } from "./HUMAN_CONIC_SECTION_FAIR";
import { humanConicSectionClamp } from "./humanConicSectionClamp";

/** Confine a stored shoulder under the arc's known lower limit. */
export function humanConicSectionBoundedShoulder(
  value: number,
  least: number,
): number {
  return Math.min(
    HUMAN_CONIC_SECTION_FAIR,
    Math.max(least, humanConicSectionClamp(value)),
  );
}
