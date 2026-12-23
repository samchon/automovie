import type { IBalletPosition } from "./IBalletPosition";

/** The positions of the feet. The numbers are authored choices for a turnout of 45 degrees at each hip, the most the default joint ranges allow. */
export const BALLET_POSITIONS = {
  /** Heel to heel. */
  first: {
    support: { out: 0.54, ahead: 0.5, turnout: 45 }, working: { out: 0.54, ahead: 0.5, turnout: 45 },
  },

  /** The same with a foot's length between the heels. */
  second: {
    support: { out: 1.09, ahead: 0.5, turnout: 45 }, working: { out: 1.09, ahead: 0.5, turnout: 45 },
  },

  /** The working foot a step ahead of the other. */
  fourth: {
    support: { out: 0.34, ahead: -0.3, turnout: 45 }, working: { out: 0.34, ahead: 1.2, turnout: 45 },
  },

  /** The working foot close before the other, crossed as far as this turnout lets the feet pass. */
  fifth: {
    support: { out: 0.41, ahead: 0.2, turnout: 45 }, working: { out: 0.41, ahead: 0.82, turnout: 45 },
  },
} as const satisfies Readonly<Record<string, IBalletPosition>>;
