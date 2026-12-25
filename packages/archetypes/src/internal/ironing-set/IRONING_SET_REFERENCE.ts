import type { AutoMovieArchetypeIroningSet } from "../../models/props/household/AutoMovieArchetypeIroningSet";

/**
 * One iron and one board. The sizes are estimates that an author can state
 * over, and those left out follow the others.
 */
export const IRONING_SET_REFERENCE: AutoMovieArchetypeIroningSet.IReference = {
  clothesIron: {
    soleLength: 0.26,
    soleWidth: 0.12,
    soleThickness: 0.012,
    bodyHeight: 0.055,
    handleHeight: 0.06,
    handleDiameter: 0.03,
    dialDiameter: 0.035,
    buttonDiameter: 0.014,
    buttonTravel: 0.004,
    mass: 1.4,
  },
  ironingBoard: {
    height: 0.9,
    boardLength: 1.2,
    boardWidth: 0.38,
    boardThickness: 0.03,
    noseLength: 0.3,
    legDiameter: 0.025,
    restLength: 0.22,
    mass: 6,
  },
};
