import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { ARMOUR_PALM_SHARE } from "./ARMOUR_PALM_SHARE";

/**
 * The build of a piece of armour. All of it is authored except the palm's
 * share: the museum records give no opening, hinge, travel, lining or color.
 */
export const ARMOUR_BUILD: AutoMovieArchetypeArmour.IBuild = {
  rim: 45,
  brow: -22.5,
  crown: 3 / 8,
  lining: 0.02,
  visor: { proud: 1.06, temple: 10, pin: 0.006, lift: 70 },
  torso: { neck: 1 / 3, shoulder: 1 / 6, arm: 1 / 3, spread: 1 / 3 },
  hand: {
    cuff: 1 / 3,
    palm: ARMOUR_PALM_SHARE,
    depth: 3 / 4,
    thumb: 1 / 3,
    fingerBend: 90,
    thumbBend: 60,
  },
  opening: { cuirass: 100, limb: 120 },
  plateColor: "#8f979e",
  mailColor: "#6f757b",
  paddingColor: "#8a7a62",
};
