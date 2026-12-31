import type { ISurfaceGapBody } from "./ISurfaceGapBody";

/** Whether one convex part is the whole surface: a solid, or one open triangle. */
export function isSinglePart({ cores, holds, corners }: ISurfaceGapBody): boolean {
  return cores ? cores.length === 1 : holds === "nothing" && corners.length === 9;
}
