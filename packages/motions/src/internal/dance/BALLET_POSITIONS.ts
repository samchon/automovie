import type { IBalletPosition } from "./IBalletPosition";

/** The positions of the feet. The numbers are authored choices for a turnout of 60 degrees at each hip. */
export const BALLET_POSITIONS = {
  /** Heel to heel. */
  first: {
    support: { out: 0.65, ahead: 0.35, turnout: 60 }, working: { out: 0.65, ahead: 0.35, turnout: 60 },
  },

  /** The same with a foot's length between the heels. */
  second: {
    support: { out: 1.2, ahead: 0.35, turnout: 60 }, working: { out: 1.2, ahead: 0.35, turnout: 60 },
  },

  /** The working foot a step ahead of the other. */
  fourth: {
    support: { out: 0.45, ahead: -0.45, turnout: 60 }, working: { out: 0.45, ahead: 1.05, turnout: 60 },
  },

  /** The working foot close before the other, heel to toe. */
  fifth: {
    support: { out: 0.3, ahead: 0.05, turnout: 60 }, working: { out: 0.3, ahead: 0.55, turnout: 60 },
  },
} as const satisfies Readonly<Record<string, IBalletPosition>>;
