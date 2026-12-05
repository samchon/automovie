import type { IPoseFrames } from "./IPoseFrames";

/** Allocate privately owned numeric frames for the composed rows. */
export function createPoseFrames(count: number): IPoseFrames {
  return {
    local: new Float64Array(4 * count),
    rotation: new Float64Array(4 * count),
    position: new Float64Array(3 * count),
  };
}
