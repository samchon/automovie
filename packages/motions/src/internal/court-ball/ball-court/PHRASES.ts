import type { IPHRASESEntryItem } from "./IPHRASESEntryItem";
import type { Kind } from "./Kind";

/**
 * Planted motion parameters. Depth scales by stature; lean is forward degrees.
 * Durations are provisional seconds.
 */
export const PHRASES: Readonly<Record<Kind, IPHRASESEntryItem>> = {
  dribbleRelease: {
    depth: 0.04,
    lean: 14,
    prepare: 0.36,
    attack: 0.21,
    flight: 0,
  },
  chestPass: {
    depth: 0.025,
    lean: 6,
    prepare: 0.37,
    attack: 0.24,
    flight: 0.42,
  },
  bouncePass: {
    depth: 0.04,
    lean: 11,
    prepare: 0.39,
    attack: 0.25,
    flight: 0.28,
  },
  setShot: { depth: 0.06, lean: 6, prepare: 0.45, attack: 0.35, flight: 0.88 },
  handballThrow: {
    depth: 0.035,
    lean: 12,
    prepare: 0.48,
    attack: 0.22,
    flight: 0.33,
  },
};
