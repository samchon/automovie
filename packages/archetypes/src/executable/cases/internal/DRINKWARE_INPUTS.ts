import { CUP_INPUTS } from "./CUP_INPUTS";
import { MUG_INPUTS } from "./MUG_INPUTS";

/** Authored non-banded measurements for every drinkware kind in family sweeps. */
export const DRINKWARE_INPUTS = {
  mug: { ...MUG_INPUTS, fullContents: 0.3 },
  cup: CUP_INPUTS,
  glass: {
    kind: "glass", wall: 0.003, height: 0.12, diameter: 0.075, mass: 0.23,
    fullContents: 0.3,
  },
  wineGlass: {
    kind: "wineGlass", wall: 0.002, mass: 0.19, fullContents: 0.215,
  },
  beerBottle: {
    kind: "beerBottle", wall: 0.0025, neckHeight: 0.06, fullContents: 0.33,
  },
  waterBottle: {
    kind: "waterBottle", wall: 0.001, height: 0.22, diameter: 0.065,
    neckDiameter: 0.028, neckHeight: 0.04, mass: 0.023, fullContents: 0.5,
  },
  wineBottle: {
    kind: "wineBottle", wall: 0.003, height: 0.3, diameter: 0.075,
    neckDiameter: 0.03, neckHeight: 0.08, mass: 0.48, fullContents: 0.75,
  },
} as const;
