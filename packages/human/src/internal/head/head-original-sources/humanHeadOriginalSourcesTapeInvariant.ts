import { HUMAN_HEAD_ORIGINAL_SOURCES_INNER } from "./HUMAN_HEAD_ORIGINAL_SOURCES_INNER";
import { HUMAN_HEAD_ORIGINAL_SOURCES_TOP } from "./HUMAN_HEAD_ORIGINAL_SOURCES_TOP";

/**
 * Originals whose every mass read lies on or below nasion, so the pre-closure
 * host serves them exactly (see the namespace comment for each read).
 */
export function humanHeadOriginalSourcesTapeInvariant(name: string): boolean {
  return (
    HUMAN_HEAD_ORIGINAL_SOURCES_TOP.has(name) ||
    HUMAN_HEAD_ORIGINAL_SOURCES_INNER.has(name) ||
    name.startsWith("globe.") ||
    name.startsWith("fissure.")
  );
}
