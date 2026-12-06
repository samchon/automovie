import type { IEquineComfortRestShape } from "./IEquineComfortRestShape";

/**
 * A resting hind hoof's tip onto its toe, its terminal bar's lower end turned
 * this many degrees behind vertical so the rim's front is lowest; its forward
 * set and lift, metres; the hips' tilt, degrees: authored.
 */
export const EQUINE_COMFORT_REST: Readonly<IEquineComfortRestShape> = {
  tip: 20,
  forward: 0.05,
  tilt: 3,
  arc: 0.04,
};
