import type { GuardCarriage as MartialArtStanceFormsGuardCarriage } from "./GuardCarriage";
import type { IGuard as IMartialArtStanceFormsGuard } from "./IGuard";

/**
 * Held guard sites, provisional readings of the coached guards that
 * `StrikingStance` cites. The Muay Thai guard holds both fists at ear height
 * just outside the jaw with the arms "projected out further" and nearly
 * vertical forearms. The taekwondo sparring guard carries the lead fist low
 * before the solar plexus and the rear fist at the lower chest, which leaves
 * the head open to the reach of kicks the stance is built for.
 */
export const GUARDS: Record<MartialArtStanceFormsGuardCarriage, IMartialArtStanceFormsGuard> = {
  highGuard: {
    lead: { inward: 0.55, up: 0.6, forward: 0.45 },
    rear: { inward: 0.7, up: 0.6, forward: 0.36 },
  },
  lowGuard: {
    lead: { inward: 0.35, up: -0.55, forward: 0.5 },
    rear: { inward: 0.6, up: -0.4, forward: 0.3 },
  },
  centreline: {
    lead: { inward: 1, up: -0.35, forward: 0.62 },
    rear: { inward: 1, up: -0.45, forward: 0.32 },
  },
};
