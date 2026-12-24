import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Where the leg's skin passes into the foot's, in the leg's bones: 2 is the
 * ankle and the knee lies one bone above it. The foot is the leg's trunk here,
 * so the band runs against the leg: the leg has its own skin above the band and
 * the foot's below it. The lengths are shares of the ankle's mean radius.
 *
 * Own: the band lies between the malleoli and the middle of the heel bone, where
 * the two skins run side by side. Over the instep they cross at an angle and
 * stay two skins.
 */
export const HUMAN_ANKLE_REACH: IHumanLimbForm.IReach = {
  from: 1.9,
  root: 1.9,
  tip: 2.09,
  to: 2.122,
  near: 0.16,
  depth: 0.25,
  band: { from: 2.1, to: 2.03, past: -0.05 },
};
