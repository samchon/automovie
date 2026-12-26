import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";

/**
 * One size of each kind, in metres and kilograms. The projection of 81 mm is
 * a luthier's figure for a full-size cello; every other value is an estimate.
 *
 * @reference [Cello.org](https://cello.org/cnc/tim35.htm): 81 mm fingerboard
 *   projection for a full-size cello
 */
export const CELLO_REFERENCE = {
  cello: {
    bodyLength: 0.755,
    lowerBout: 0.44,
    waist: 0.23,
    upperBout: 0.34,
    bodyDepth: 0.12,
    bodyStop: 0.4,
    neckLength: 0.29,
    neckWidth: 0.045,
    endpinLength: 0.3,
    boardLength: 0.58,
    projection: 0.081,
    bridgeHeight: 0.09,
    stringSpacing: 0.012,
    mass: 4,
  },
  bow: {
    length: 0.71,
    stickDiameter: 0.009,
    hairDrop: 0.02,
    frogLength: 0.055,
    mass: 0.08,
  },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeCello.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeCello.Dimension, number>>>
  >
>;
