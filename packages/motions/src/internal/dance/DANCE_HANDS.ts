import type { IHandPlace } from "../gesture/IHandPlace";

const INWARD = { x: -1, y: 0, z: 0 } as const;

/** Loose hands at the waist, before the chest and in the air. The numbers are authored choices. */
export const DANCE_HANDS = {
  low: {
    from: { side: "hip" },
    out: 0.2,
    up: 0.5,
    ahead: 0.7,
    fingers: { x: -0.3, y: 0.2, z: 1 },
    palm: INWARD,
  },
  high: {
    from: { side: "shoulder" },
    up: -0.3,
    ahead: 0.7,
    fingers: { x: -0.4, y: 1, z: 0.5 },
    palm: INWARD,
  },
  air: {
    from: { side: "shoulder" },
    out: 0.4,
    up: 1.2,
    ahead: 0.6,
    fingers: { x: 0.2, y: 1, z: 0.2 },
    palm: INWARD,
  },
} as const satisfies Readonly<Record<string, IHandPlace>>;
