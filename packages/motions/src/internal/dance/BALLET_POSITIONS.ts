import { FOOT_SHARES } from "./FOOT_SHARES";
import type { IBalletPosition } from "./IBalletPosition";

/**
 * The positions of the feet, for every turnout from 35 degrees at each hip.
 *
 * How far the feet are apart is an authored choice of each position.
 *
 * @todo Waits for the engine to place a contact on a part that the same action places.
 *   Then the heels meet, and the heel of the fifth position meets the toes, by contact.
 */
export const BALLET_POSITIONS = {
  /** Heel to heel. */
  first: {
    support: { out: { footBreadth: FOOT_SHARES.heelHalf } }, working: { out: { footBreadth: FOOT_SHARES.heelHalf } },
  },

  /** The same with a foot's length between the heels. */
  second: {
    support: { out: { footBreadth: FOOT_SHARES.heelHalf, footLength: 0.5 } },
    working: { out: { footBreadth: FOOT_SHARES.heelHalf, footLength: 0.5 } },
  },

  /** The working foot a step ahead of the other. */
  fourth: { support: { ahead: { footLength: -0.75 } }, working: { ahead: { footLength: 0.75 } } },

  /** The working foot close before the other. */
  fifth: { support: { ahead: { footLength: -0.31 } }, working: { ahead: { footLength: 0.31 } } },
} as const satisfies Readonly<Record<string, IBalletPosition>>;
