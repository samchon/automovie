import type { IMeasureContext } from "./IMeasureContext";
import { viewPieces } from "./viewPieces";

/**
 * Put together what every measure of one motion reads.
 *
 * @param laid The motion before its corrections, or `null` when nobody knows it.
 */
export function createContext(
  { staging, schedule, motion }: Pick<IMeasureContext, "staging" | "schedule" | "motion">,
  laid: IMeasureContext["laid"],
): IMeasureContext {
  return { staging, schedule, motion, pieces: viewPieces(staging, motion), laid };
}
