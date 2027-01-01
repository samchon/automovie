import type { AutoMovieArchetypeArmour } from "../../../templates/weapons/AutoMovieArchetypeArmour";

export const ARMOUR_BUILD: Readonly<AutoMovieArchetypeArmour.IBuild> = {
  facet: 22.5, rim: 45, brow: -22.5, crown: 0.375, lining: 0.02,
  visor: { proud: 1.06, temple: 10, pin: 0.006, lift: 70 },
  torso: { neck: 1 / 3, shoulder: 1 / 6, arm: 1 / 3, spread: 1 / 3 },
  hand: { cuff: 1 / 3, palm: 116 / 193, depth: 0.75, thumb: 1 / 3, fingerBend: 90, thumbBend: 60 },
  opening: { cuirass: 100, limb: 120 },
};
