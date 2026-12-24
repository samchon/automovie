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
    { place: -0.103, girth: { wristCircumference: 1.0434 }, ratio: 0.7176, square: 0.0587, side: 0.0011, front: -0.0711 },
    { place: 0.205, girth: { wristCircumference: 0.4946, handCircumference: 0.6017 }, ratio: 0.6458, square: 0.078, side: -0.2495, front: -0.3157 },
    { place: 0.463, girth: { handCircumference: 1.0827 }, ratio: 0.4482, square: 0.1095, side: -0.2439, front: -0.2564 },
    { place: 0.668, girth: { handCircumference: 0.9731 }, ratio: 0.3955, square: 0.0358, side: -0.2308, front: -0.1148 },
    { place: 0.874, girth: { handCircumference: 1 }, ratio: 0.3339, square: -0.082, side: -0.2648, front: -0.0782 },
    { place: 1.048, girth: { handCircumference: 0.8968 }, ratio: 0.4137, square: -0.1148, side: -0.5308, front: -0.1865 },
    { place: 1.232, girth: { handCircumference: 0.3717 }, ratio: 0.8535, square: 0.0082, side: -0.5818, front: -1.3739 },
  ],
  swellings: {
    thenar: { place: 0.19, direction: 337.2, height: 0.2919, above: 0.222, below: 0.171, width: 48.7 },
    hypothenar: { place: 0.75, direction: 205.8, height: 0.6033, above: 0.314, below: 0.366, width: 25.1 },
    palmHollow: { place: 0.754, direction: 274.8, height: 0.1648, above: 0.228, below: 0.351, width: 65.1 },
    metacarpalPads: { place: 1.176, direction: 239.5, height: 0.418, above: 0.39, below: 0.115, width: 128.6 },
    indexKnuckle: { place: 1.018, direction: 347.1, height: 0.4768, above: 0.165, below: 0.11, width: 19.4 },
    middleKnuckle: { place: 1.049, direction: 54, height: 0.1893, above: 0.249, below: 0.143, width: 36.8 },
    ringKnuckle: { place: 1.106, direction: 170.5, height: -0.1044, above: 0.129, below: 0.11, width: 28.3 },
    littleKnuckle: { place: 1.086, direction: 194.6, height: 0.6769, above: 0.237, below: 0.202, width: 19 },
    firstInterosseous: { place: 0.591, direction: 328.2, height: 1.1329, above: 0.357, below: 0.418, width: 23.8 },
    dorsum: { place: 0.354, direction: 84.5, height: 0.1013, above: 0.287, below: 0.302, width: 41 },
    thumbWebHollow: { place: 0.652, direction: 331.3, height: -0.5394, above: 0.152, below: 0.2, width: 19 },
  },
  reach: { from: -0.12, root: -0.12, to: 1.3, depth: 0, near: 0, round: [{ from: 1.048, to: 1.3, power: 2.5 }], lean: { from: 0.205, to: 1.027 } },
};
