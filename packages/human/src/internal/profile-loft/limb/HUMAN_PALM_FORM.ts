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
    { place: -0.103, girth: { wristCircumference: 1.0404 }, ratio: 0.7266, square: 0.0571, side: -0.0078, front: -0.072 },
    { place: 0.205, girth: { wristCircumference: 0.4999, handCircumference: 0.6112 }, ratio: 0.6457, square: 0.0733, side: -0.2363, front: -0.3122 },
    { place: 0.463, girth: { handCircumference: 1.1094 }, ratio: 0.4345, square: 0.0992, side: -0.2237, front: -0.2269 },
    { place: 0.668, girth: { handCircumference: 0.9756 }, ratio: 0.3515, square: 0.0445, side: -0.185, front: -0.0154 },
    { place: 0.874, girth: { handCircumference: 1 }, ratio: 0.3051, square: -0.0778, side: -0.2452, front: 0.0477 },
    { place: 1.048, girth: { handCircumference: 0.9115 }, ratio: 0.4646, square: -0.0735, side: -0.51, front: -0.0496 },
    { place: 1.232, girth: { handCircumference: 0.5097 }, ratio: 0.7424, square: -0.0069, side: -0.3404, front: -1.1475 },
  ],
  swellings: {
    thenar: { place: 0.207, direction: 339, height: 0.307, above: 0.249, below: 0.143, width: 43.7 },
    hypothenar: { place: 0.733, direction: 207.1, height: 0.7591, above: 0.292, below: 0.39, width: 26.9 },
    palmHollow: { place: 0.745, direction: 286.4, height: 0.2808, above: 0.255, below: 0.39, width: 55 },
    metacarpalPads: { place: 1.21, direction: 236.1, height: 0.5204, above: 0.509, below: 0.16, width: 140 },
    indexKnuckle: { place: 0.986, direction: 344.4, height: 0.4924, above: 0.136, below: 0.133, width: 19.9 },
    middleKnuckle: { place: 1.041, direction: 52, height: 0.1588, above: 0.22, below: 0.154, width: 36.6 },
    ringKnuckle: { place: 1.113, direction: 181.9, height: -0.0814, above: 0.11, below: 0.11, width: 32.1 },
    littleKnuckle: { place: 1.1, direction: 196.2, height: 0.7123, above: 0.285, below: 0.241, width: 19 },
    firstInterosseous: { place: 0.543, direction: 325.3, height: 1.2005, above: 0.31, below: 0.449, width: 22.9 },
    dorsum: { place: 0.344, direction: 83.1, height: 0.0912, above: 0.282, below: 0.312, width: 42.5 },
    thumbWebHollow: { place: 0.628, direction: 325.2, height: -0.5832, above: 0.163, below: 0.209, width: 19 },
  },
  reach: { from: -0.12, root: -0.12, to: 1.3, depth: 0, near: 0, round: [{ from: 1.048, to: 1.3, power: 2.5 }], lean: { from: 0.205, to: 1.027 } },
};
