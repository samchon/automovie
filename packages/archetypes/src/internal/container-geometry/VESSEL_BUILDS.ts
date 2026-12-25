import type { AutoMovieArchetypeVessel } from "../../models/props/container/AutoMovieArchetypeVessel";

const WELL = { wall: 0.005, floor: 0.005 } as const;
const POT = { foot: 1, grip: 0.025 } as const;
const LID = {
  plate: 0.003,
  lip: 0.01,
  slack: 0.001,
  knob: { diameter: 0.034, height: 0.016, stem: 0.014, neck: 0.5 },
  lift: 0.12,
} as const;

/**
 * The build of each vessel. The makers state outside sizes and masses and none
 * of these, so all of them are estimates.
 */
export const VESSEL_BUILDS: AutoMovieArchetypeVessel.IBuilds = {
  bowl: {
    ...WELL,
    foot: 0.5,
    material: "ceramic",
  },
  ashtray: {
    ...WELL,
    material: "glass",
    foot: 1,
    notches: { count: 4, turn: 12, depth: 0.25 },
  },
  saucepan: {
    ...WELL,
    ...POT,
    handle: 0.18,
    lid: LID,
  },
  stockpot: {
    ...WELL,
    ...POT,
    sides: { bar: 0.1, stand: 0.03 },
    lid: LID,
  },
  vase: { ...WELL, foot: 1 },
};
