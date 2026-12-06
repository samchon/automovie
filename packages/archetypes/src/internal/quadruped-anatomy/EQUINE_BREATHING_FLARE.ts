import type { IEquineBreathingFlare } from "./IEquineBreathingFlare";

/**
 * The rate at which the nostrils flare fully on each breath, breaths per
 * minute, and how much a full flare widens them, a fraction of their radius:
 * authored.
 */
export const EQUINE_BREATHING_FLARE: Readonly<IEquineBreathingFlare> = {
  rate: 90,
  widen: 0.6,
};
