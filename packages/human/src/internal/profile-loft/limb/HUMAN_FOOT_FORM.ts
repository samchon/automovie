import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Foot without its toes, from the heel under the ankle to the ball round the second metatarsal.
 *
 * ESTIMATE: the places are those of the named muscles and bones. The shares
 * were fitted to the skin of one woman and stand for every adult until more
 * bodies are fitted.
 */
export const HUMAN_FOOT_FORM: IHumanLimbForm = {
  stations: [
    { place: -0.261, girth: { ballOfFootCircumference: 0.8123 }, ratio: 1.188, square: 0.15, side: -0.3653, front: -0.3246 },
    { place: -0.043, girth: { ballOfFootCircumference: 0.9098 }, ratio: 0.9062, square: 0.15, side: -0.2987, front: -0.1896 },
    { place: 0.173, girth: { ballOfFootCircumference: 1.0798 }, ratio: 0.9599, square: 0.0452, side: -0.1578, front: -0.0529 },
    { place: 0.413, girth: { ballOfFootCircumference: 1.027 }, ratio: 0.8369, square: 0.0041, side: -0.1047, front: 0.0463 },
    { place: 0.664, girth: { ballOfFootCircumference: 0.9791 }, ratio: 0.6724, square: 0.0095, side: -0.1104, front: 0.0647 },
    { place: 0.916, girth: { ballOfFootCircumference: 1 }, ratio: 0.6426, square: 0.0399, side: -0.0306, front: -0.018 },
    { place: 1.098, girth: { ballOfFootCircumference: 0.7219 }, ratio: 0.73, square: 0.1195, side: -0.2097, front: -0.3551 },
  ],
  swellings: {
    heelPad: { place: -0.28, direction: 289.6, height: 0.3046, above: 0.11, below: 0.416, width: 101.6 },
    calcaneus: { place: -0.186, direction: 208.1, height: 0.1685, above: 0.169, below: 0.278, width: 39 },
    archHollow: { place: 0.313, direction: 297.3, height: -0.1693, above: 0.236, below: 0.243, width: 54.1 },
    lateralBorder: { place: 0.432, direction: 212, height: 0.3418, above: 0.465, below: 0.499, width: 22.8 },
    instep: { place: 0.163, direction: 80.4, height: 0.6676, above: 0.272, below: 0.347, width: 43.1 },
    navicular: { place: 0.152, direction: 1.2, height: 0.0873, above: 0.174, below: 0.207, width: 24.5 },
    halluxBall: { place: 0.948, direction: 339.5, height: 0.3094, above: 0.215, below: 0.17, width: 29.7 },
    littleBall: { place: 1.067, direction: 187.9, height: 0.9173, above: 0.253, below: 0.113, width: 21.5 },
    metatarsalPad: { place: 0.954, direction: 252.9, height: 0.1373, above: 0.324, below: 0.136, width: 138.7 },
    peronealTubercle: { place: 0.044, direction: 181.2, height: 0.0606, above: 0.243, below: 0.215, width: 20.7 },
    halluxTendon: { place: 0.642, direction: 59.7, height: 0.1864, above: 0.157, below: 0.489, width: 39.1 },
    dorsumSide: { place: 0.813, direction: 197.1, height: 0.4464, above: 0.4, below: 0.219, width: 19 },
  },
  reach: { from: -0.36, root: -0.36, to: 1.257, depth: 0, near: 0, round: [{ from: -0.043, to: -0.42, power: 2.4 }, { from: 1.024, to: 1.257, power: 2.5 }], lean: { from: 0.446, to: 1.045 } },
};
