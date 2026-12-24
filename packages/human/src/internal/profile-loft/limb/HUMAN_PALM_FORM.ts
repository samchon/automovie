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
    { place: -0.103, girth: { wristCircumference: 1.0373 }, ratio: 0.7577, square: 0.0415, side: -0.0112, front: -0.0697 },
    { place: 0.205, girth: { wristCircumference: 0.4986, handCircumference: 0.6101 }, ratio: 0.6067, square: 0.1141, side: -0.2499, front: -0.3344 },
    { place: 0.463, girth: { handCircumference: 1.1012 }, ratio: 0.4093, square: 0.1243, side: -0.2198, front: -0.2141 },
    { place: 0.668, girth: { handCircumference: 0.9728 }, ratio: 0.3519, square: 0.0347, side: -0.1816, front: 0.0432 },
    { place: 0.874, girth: { handCircumference: 1 }, ratio: 0.3208, square: -0.037, side: -0.255, front: 0.098 },
    { place: 1.048, girth: { handCircumference: 0.8429 }, ratio: 0.4823, square: -0.0715, side: -0.5038, front: -0.0631 },
    { place: 1.232, girth: { handCircumference: 0.3773 }, ratio: 0.8746, square: 0.0088, side: -0.4531, front: -1.5756 },
  ],
  swellings: {
    thenar: { place: 0.156, direction: 346.2551, height: 0.291, above: 0.2101, below: 0.1627, width: 38.25 },
    hypothenar: { place: 0.7206, direction: 207.9214, height: 0.75, above: 0.2932, below: 0.3935, width: 27.7914 },
    palmHollow: { place: 0.7681, direction: 286.1525, height: 0.294, above: 0.2572, below: 0.3709, width: 57.4546 },
    metacarpalPads: { place: 1.1655, direction: 232.241, height: 0.4456, above: 0.618, below: 0.1423, width: 118.1612 },
    indexKnuckle: { place: 0.9839, direction: 345.295, height: 0.4808, above: 0.1463, below: 0.1147, width: 19 },
    middleKnuckle: { place: 0.996, direction: 54.3827, height: 0.1688, above: 0.2521, below: 0.1334, width: 52.6179 },
    ringKnuckle: { place: 1.137, direction: 188.9082, height: -0.1613, above: 0.11, below: 0.1307, width: 34.605 },
    littleKnuckle: { place: 1.0917, direction: 196.2137, height: 0.8501, above: 0.3078, below: 0.1775, width: 19 },
    firstInterosseous: { place: 0.5566, direction: 324.9959, height: 1.2408, above: 0.3487, below: 0.4372, width: 24.2734 },
    dorsum: { place: 0.2955, direction: 82.2267, height: 0.1599, above: 0.2403, below: 0.2695, width: 47.6254 },
    thumbWebHollow: { place: 0.6417, direction: 327.8062, height: -0.6321, above: 0.166, below: 0.1902, width: 19 },
  },
  reach: { from: -0.12, root: -0.12, to: 1.3, depth: 0, near: 0, round: [{ from: 1.048, to: 1.3, power: 2.5 }], lean: { from: 0.205, to: 1.027 } },
};
