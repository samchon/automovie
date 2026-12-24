import type { coupleDance } from "./coupleDance";

/** Where the hands of someone are who dances the leader's part alone, as if around a partner. */
const ALONE: coupleDance.IStyle["alone"] = {
  left: {
    from: { side: "shoulder" },
    out: 1.3,
    up: 0,
    ahead: 0.6,
    fingers: { x: 0.3, y: 0.3, z: 1 },
    palm: { x: -1, y: 0, z: 0 },
  },
  right: {
    from: { side: "shoulder" },
    out: 0,
    up: -0.3,
    ahead: 1,
    fingers: { x: -1, y: 0, z: 0.2 },
    palm: { x: 0, y: 0, z: -1 },
  },
};

/** How a waltz and a salsa are danced. The numbers are authored choices. */
export const COUPLE_STYLES = {
  /** Up on the balls of the feet on two and three, down into the bent knees on one. */
  waltz: {
    meter: 3, swing: 2, lift: 0.012,
    stance: { aside: 0.5 },
    reach: { out: 1, up: 0, ahead: 0.5 }, arch: 0.5,
    moves: {
      lead: [{ type: "bounce", knee: 14, pitch: 0, pattern: [1, 0, 0] }],
      follow: [{ type: "bounce", knee: 14, pitch: 0, pattern: [1, 0, 0] }],
    },
    heels: [
      { at: 0, degrees: 0 }, { at: 2, degrees: 0 }, { at: 4, degrees: 0 },
      { at: 6, degrees: 25 }, { at: 8, degrees: 25 }, { at: 10, degrees: 0 },
    ],
    alone: ALONE,
  },

  /** Small steps, the hips over the foot that lands and turning as they cross. */
  salsa: {
    meter: 4, swing: 3, lift: 0.01,
    stance: { aside: 0.25 },
    reach: { out: 0.7, up: -0.2, ahead: 0.7 }, arch: 0.5,
    moves: {
      lead: [{ type: "sway", shift: { shares: { hipHalfWidth: 0.4 } }, twist: 8, pattern: [1, 1, 1, 0] }],
      follow: [{ type: "sway", shift: { shares: { hipHalfWidth: 0.4 } }, twist: 8, pattern: [1, 1, 1, 0], first: "right" }],
    },
    alone: ALONE,
  },
} as const satisfies Readonly<Record<string, coupleDance.IStyle>>;
