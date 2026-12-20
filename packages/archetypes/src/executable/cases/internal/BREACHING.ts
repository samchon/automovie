import { WALL_INPUTS } from "./WALL_INPUTS";

/** Four courses of loose blocks and a synthetic fracture threshold in joules. */
export const BREACHING = {
  ...WALL_INPUTS.full,
  breach: { centre: 0, bottom: 0.8, width: 0.9, height: 0.85 },
  fractureEnergy: 2000,
} as const;
