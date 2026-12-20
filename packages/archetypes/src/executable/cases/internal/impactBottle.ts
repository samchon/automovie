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
