import type { IWindHold } from "./IWindHold";

/** The holds of the three instruments. The slants are authored choices. */
export const WIND_HOLDS = {
  /** Across the mouth, out to the player's right and a little down. */
  flute: {
    mouthpiece: "embouchure", holder: "left", keys: "rightKeyRow",
    facing: { y: { x: -0.15, y: 1, z: -0.3 }, z: { x: 0, y: 0.3, z: 1 } },
  },

  /** Hanging in front from its strap, the mouthpiece level. */
  saxophone: {
    mouthpiece: "mouthpiece", holder: "left", keys: "rightKeys",
    facing: { y: { x: 0, y: 0.2, z: -1 }, z: { x: 0, y: 1, z: 0.2 } },
  },

  /** Straight ahead and a little down. */
  trumpet: {
    mouthpiece: "mouthpiece", holder: "left",
    facing: { y: { x: 0, y: 0.15, z: -1 }, z: { x: 0, y: 1, z: 0.15 } },
  },
} as const satisfies Readonly<Record<string, IWindHold>>;
