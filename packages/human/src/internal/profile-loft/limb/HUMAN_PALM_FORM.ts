import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Hand without its digits, from the wrist to the web between the fingers round the third metacarpal.
 *
 * ESTIMATE: the places are those of the named muscles and bones. The shares
 * were fitted to the skin of one woman and stand for every adult until more
 * bodies are fitted.
 */
export const HUMAN_PALM_FORM: IHumanLimbForm = {
  stations: [
    { place: -0.103, girth: { wristCircumference: 1.0458 }, ratio: 0.7144, square: 0.0441, side: -0.0054, front: -0.0776 },
    { place: 0.205, girth: { wristCircumference: 0.4881, handCircumference: 0.5932 }, ratio: 0.5999, square: 0.0989, side: -0.1749, front: -0.3238 },
    { place: 0.463, girth: { handCircumference: 0.9955 }, ratio: 0.4556, square: 0.1114, side: -0.2196, front: -0.3404 },
    { place: 0.668, girth: { handCircumference: 0.9969 }, ratio: 0.4769, square: -0.0261, side: -0.1774, front: -0.3039 },
    { place: 0.874, girth: { handCircumference: 1 }, ratio: 0.419, square: -0.0882, side: -0.2323, front: -0.2798 },
    { place: 1.048, girth: { handCircumference: 0.9103 }, ratio: 0.367, square: -0.0828, side: -0.2899, front: -0.3595 },
    { place: 1.232, girth: { handCircumference: 0.3456 }, ratio: 1.1706, square: -0.0999, side: -0.4462, front: -0.8704 },
  ],
  swellings: {
    thenar: { place: 0.227, direction: 322.9, height: 0.4602, above: 0.211, below: 0.262, width: 37.1 },
    hypothenar: { place: 0.593, direction: 200.4, height: 0.242, above: 0.224, below: 0.85, width: 15.5 },
    palmHollow: { place: 0.711, direction: 265.8, height: -0.3353, above: 0.266, below: 0.499, width: 78.7 },
    metacarpalPads: { place: 0.989, direction: 267.2, height: 0.1102, above: 0.098, below: 0.133, width: 131.3 },
    indexKnuckle: { place: 0.977, direction: 348, height: 0.1075, above: 0.19, below: 0.091, width: 11.1 },
    middleKnuckle: { place: 1.052, direction: 64.2, height: 0.1678, above: 0.17, below: 0.153, width: 23.1 },
    ringKnuckle: { place: 1.033, direction: 154.3, height: -0.0464, above: 0.124, below: 0.085, width: 28.4 },
    littleKnuckle: { place: 1.05, direction: 183.7, height: 0.0992, above: 0.105, below: 0.058, width: 12.5 },
    firstInterosseous: { place: 0.83, direction: 342.7, height: 0.5778, above: 0.42, below: 0.358, width: 17.7 },
    dorsum: { place: 0.39, direction: 90.4, height: 0.1491, above: 0.291, below: 0.211, width: 46.3 },
    thumbWebHollow: { place: 0.835, direction: 349.5, height: -0.3634, above: 0.184, below: 0.345, width: 14.9 },
  },
  reach: { from: -0.12, root: -0.12, to: 1.396, depth: 0, near: 0, round: [{ from: 1.048, to: 1.396, power: 2.5 }], lean: { from: 0.205, to: 1.027 } },
};
