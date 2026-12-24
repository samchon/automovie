import type { AutoMovieArchetypeVessel } from "../../models/props/container/AutoMovieArchetypeVessel";
import { VESSEL_COLORS } from "./VESSEL_COLORS";
import { VESSEL_GRIP } from "./VESSEL_GRIP";
import { VESSEL_HANDLE } from "./VESSEL_HANDLE";
import { VESSEL_WALL } from "./VESSEL_WALL";

const WELL = { wall: VESSEL_WALL, floor: VESSEL_WALL } as const;
const LID = {
  plate: 0.003,
  lip: 0.01,
  slack: 0.001,
  knob: { diameter: 0.034, height: 0.016, stem: 0.014 },
  lift: 0.12,
  color: "#c4c7cb",
  knobColor: "#2c2f33",
} as const;
const HANDLE: string = "#2c2f33";

/**
 * The build of each vessel. The makers state outside sizes and masses and none
 * of these, so all of them are authored.
 */
export const VESSEL_BUILDS: AutoMovieArchetypeVessel.IBuilds = {
  bowl: {
    ...WELL,
    foot: 0.5,
    material: "ceramic",
    held: "two-hand",
    color: VESSEL_COLORS.bowl,
  },
  ashtray: {
    ...WELL,
    material: "glass",
    held: "precision",
    foot: 1,
    notches: { count: 4, turn: 12, depth: 0.25 },
    color: VESSEL_COLORS.ashtray,
  },
  saucepan: {
    ...WELL,
    foot: 1,
    grip: VESSEL_GRIP,
    handle: VESSEL_HANDLE,
    lid: LID,
    color: VESSEL_COLORS.saucepan,
    handleColor: HANDLE,
  },
  stockpot: {
    ...WELL,
    foot: 1,
    grip: VESSEL_GRIP,
    sides: { bar: 0.1, stand: 0.03 },
    lid: LID,
    color: VESSEL_COLORS.stockpot,
    handleColor: HANDLE,
  },
  vase: { ...WELL, foot: 1, color: VESSEL_COLORS.vase },
};
