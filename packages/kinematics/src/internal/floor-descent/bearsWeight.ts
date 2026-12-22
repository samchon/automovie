import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

/** Whether a part rests on the floor by its own surface. A hand or a foot is led there by its limb. */
export function bearsWeight(part: Reader.IContact["part"]): boolean {
  return !part.endsWith("Hand") && !part.endsWith("Foot");
}
