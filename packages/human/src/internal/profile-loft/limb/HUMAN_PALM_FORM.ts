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
    { place: -0.1, girth: { wristCircumference: 1.0519 }, ratio: 0.7514, square: 0.0358, side: -0.0625, front: -0.0591 },
    { place: 0.2, girth: { wristCircumference: 0.4781, handCircumference: 0.5738 }, ratio: 0.6619, square: 0.0776, side: -0.2452, front: -0.3111 },
    { place: 0.45, girth: { handCircumference: 0.9703 }, ratio: 0.5061, square: 0.0754, side: -0.2551, front: -0.3405 },
    { place: 0.65, girth: { handCircumference: 0.9876 }, ratio: 0.4831, square: -0.0577, side: -0.1545, front: -0.3074 },
    { place: 0.85, girth: { handCircumference: 1 }, ratio: 0.4223, square: -0.1094, side: -0.1842, front: -0.2956 },
    { place: 1.02, girth: { handCircumference: 0.8555 }, ratio: 0.3643, square: -0.1198, side: -0.258, front: -0.3935 },
    { place: 1.2, girth: { handCircumference: 0.3339 }, ratio: 1.1169, square: -0.1093, side: -0.4281, front: -0.8992 },
  ],
  swellings: {
    thenar: { place: 0.25, direction: 328.9, height: 0.444, above: 0.317, below: 0.221, width: 39.8 },
    hypothenar: { place: 0.478, direction: 199.1, height: 0.1887, above: 0.192, below: 0.752, width: 17.3 },
    palmHollow: { place: 0.7, direction: 267.6, height: -0.3723, above: 0.267, below: 0.449, width: 79.5 },
    metacarpalPads: { place: 0.958, direction: 307.5, height: 0.0713, above: 0.107, below: 0.137, width: 117.1 },
    indexKnuckle: { place: 0.944, direction: 10.3, height: 0.1238, above: 0.19, below: 0.091, width: 10.2 },
    middleKnuckle: { place: 1.027, direction: 63.6, height: 0.2141, above: 0.158, below: 0.148, width: 29.7 },
    ringKnuckle: { place: 0.997, direction: 130.2, height: 0.1446, above: 0.137, below: 0.078, width: 20.5 },
    littleKnuckle: { place: 1.073, direction: 145.8, height: 0.1501, above: 0.1, below: 0.057, width: 11.3 },
    firstInterosseous: { place: 0.758, direction: 349.9, height: 0.3947, above: 0.4, below: 0.351, width: 23.5 },
    dorsum: { place: 0.391, direction: 79.8, height: 0.1081, above: 0.259, below: 0.199, width: 50.1 },
    thumbWebHollow: { place: 0.793, direction: 2.9, height: -0.3939, above: 0.214, below: 0.351, width: 16.7 },
  },
  reach: { from: -0.12, root: -0.12, to: 1.36, depth: 0, near: 0, round: [{ from: 1.02, to: 1.36, power: 2.5 }], lean: { from: 0.2, to: 1 } },
};
