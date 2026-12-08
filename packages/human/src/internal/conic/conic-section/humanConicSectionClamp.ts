import { HUMAN_CONIC_SECTION_EDGE } from "./HUMAN_CONIC_SECTION_EDGE";

/** Confine a share to the model's bounds. */
export function humanConicSectionClamp(share: number): number {
  return Math.min(
    1 - HUMAN_CONIC_SECTION_EDGE,
    Math.max(HUMAN_CONIC_SECTION_EDGE, share),
  );
}
