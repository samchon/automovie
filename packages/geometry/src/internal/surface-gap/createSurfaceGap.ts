import { createSeparation } from "../shape-separation/createSeparation";
import type { ISurfaceGap } from "./ISurfaceGap";

/** Create a record for readings of gaps to fill. */
export function createSurfaceGap(): ISurfaceGap {
  return { ...createSeparation(), least: true, spread: 0 };
}
