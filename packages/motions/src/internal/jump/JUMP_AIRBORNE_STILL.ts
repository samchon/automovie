import type { IJumpAirborneTouchdown } from "./IJumpAirborneTouchdown";

/**
 * An upright touchdown has no attitude offset.
 */
export const JUMP_AIRBORNE_STILL: IJumpAirborneTouchdown = {
  about: { x: 0, y: 0, z: 0 },
  axis: { x: 0, y: 1, z: 0 },
  angle: 0,
};
