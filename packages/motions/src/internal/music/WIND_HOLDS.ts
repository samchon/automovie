import type { IWindHold } from "./IWindHold";

/** The holds of the three instruments. The slants are authored choices. */
export const WIND_HOLDS = {
  /** Across the mouth, out to the player's right and a little down. */
  flute: {
    mouthpiece: "embouchure", holder: "left",
    facing: { y: { x: -0.15, y: 1, z: -0.3 }, z: { x: 0, y: 0.3, z: 1 } },
    keys: [
      { digit: "indexTip", site: "rightKey1", drive: "rightKey1Hinge" },
      { digit: "middleTip", site: "rightKey2", drive: "rightKey2Hinge" },
      { digit: "ringTip", site: "rightKey3", drive: "rightKey3Hinge" },
      { digit: "littleTip", site: "rightLittleKey", drive: "rightLittleKeyHinge" },
    ],
  },

  /** Hanging in front from its strap, the mouthpiece level. */
  saxophone: {
    mouthpiece: "mouthpiece", holder: "left",
    facing: { y: { x: 0, y: 0.2, z: -1 }, z: { x: 0, y: 1, z: 0.2 } },
    keys: [
      { digit: "indexTip", site: "rightKey1", drive: "rightKey1Hinge" },
      { digit: "middleTip", site: "rightKey2", drive: "rightKey2Hinge" },
      { digit: "ringTip", site: "rightKey3", drive: "rightKey3Hinge" },
    ],
  },

  /** Straight ahead and a little down. */
  trumpet: {
    mouthpiece: "mouthpiece", holder: "left",
    facing: { y: { x: 0, y: 0.15, z: -1 }, z: { x: 0, y: 1, z: 0.15 } },
    keys: [
      { digit: "indexTip", site: "valve1", drive: "valve1" },
      { digit: "middleTip", site: "valve2", drive: "valve2" },
      { digit: "ringTip", site: "valve3", drive: "valve3" },
    ],
  },
} as const satisfies Readonly<Record<string, IWindHold>>;
