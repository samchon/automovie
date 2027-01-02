import type { AutoMovieArchetypeCookingPot } from "../../../templates/props/AutoMovieArchetypeCookingPot";
import { COOKING_POT_LID_BUILD } from "./COOKING_POT_LID_BUILD";

export const COOKING_POT_BUILDS: Readonly<Record<AutoMovieArchetypeCookingPot.Kind, AutoMovieArchetypeCookingPot.IBuild>> = {
  saucepan: {
    wall: 0.005,
    floor: 0.005,
    foot: 1,
    grip: 0.025,
    roughness: 0.35,
    handle: 0.18,
    lid: COOKING_POT_LID_BUILD,
  },
  stockpot: {
    wall: 0.005,
    floor: 0.005,
    foot: 1,
    grip: 0.025,
    roughness: 0.35,
    sides: { bar: 0.1, stand: 0.03 },
    lid: COOKING_POT_LID_BUILD,
  },
};
