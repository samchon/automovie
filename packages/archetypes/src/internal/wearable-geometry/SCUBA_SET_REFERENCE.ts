import type { AutoMovieArchetypeScubaSet } from "../../models/props/equipment/AutoMovieArchetypeScubaSet";

/**
 * An estimated jacket, valve, hose and second stage where the author states
 * none, metres. No product was measured for it.
 */
export const SCUBA_SET_REFERENCE: Readonly<
  Record<AutoMovieArchetypeScubaSet.ShapeDimension, number>
> = {
  jacketWidth: 0.36,
  jacketHeight: 0.5,
  jacketDepth: 0.06,
  plateDepth: 0.02,
  bandWidth: 0.1,
  bandHeight: 0.05,
  valveDiameter: 0.03,
  valveHeight: 0.03,
  firstDiameter: 0.07,
  hoseDiameter: 0.012,
  hoseSide: 0.17,
  secondDiameter: 0.065,
  secondDepth: 0.04,
  mouthSide: 0.1,
  mouthRise: 0.05,
  mouthReach: 0.15,
};
