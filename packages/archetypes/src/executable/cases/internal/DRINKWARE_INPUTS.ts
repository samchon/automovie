import { AutoMovieArchetypeDrinkware } from "../../../models/props/container/AutoMovieArchetypeDrinkware";

/**
 * Half-litre impact fixture. The geometry is authored for this case.
 * Only the two impact energies come from Bolliger et al. (2009).
 */
export function impactBottle(fill: number) {
  return {
    kind: "beerBottle",
    model: "specimen",
    height: 0.246,
    diameter: 0.069,
    neckHeight: 0.06,
    neckDiameter: 0.026,
    wall: 0.0025,
    mass: 0.285,
    fullContents: 0.5,
    fill,
    fracture: AutoMovieArchetypeDrinkware.BREAKING[fill],
  } as const;
}

/** Loop and wall measurements for the ceramic grip cases. */
export const CUP_INPUTS = {
  kind: "cup", wall: 0.003, handleLoop: 0.034, handleOpening: 0.026, handleDiameter: 0.009,
  fullContents: 0.18,
} as const;

export const MUG_INPUTS = {
  kind: "mug", wall: 0.004, handleLoop: 0.052, handleOpening: 0.03, handleDiameter: 0.012,
  mass: 0.31,
} as const;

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
