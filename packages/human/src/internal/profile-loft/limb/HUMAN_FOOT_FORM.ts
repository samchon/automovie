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
    { place: -0.2, girth: { ballOfFootCircumference: 0.8649 }, ratio: 1.1265, square: 0.105, side: -0.2659, front: -0.1766 },
    { place: 0, girth: { ballOfFootCircumference: 0.9185 }, ratio: 0.8911, square: 0.1855, side: -0.2837, front: -0.1876 },
    { place: 0.2, girth: { ballOfFootCircumference: 1.0825 }, ratio: 1.2139, square: 0.1683, side: -0.2237, front: -0.0098 },
    { place: 0.42, girth: { ballOfFootCircumference: 1.0421 }, ratio: 0.8446, square: 0.079, side: -0.0736, front: 0.0329 },
    { place: 0.65, girth: { ballOfFootCircumference: 0.9776 }, ratio: 0.6584, square: 0.0137, side: -0.1143, front: -0.0734 },
    { place: 0.88, girth: { ballOfFootCircumference: 1 }, ratio: 0.4614, square: 0.0426, side: 0.0304, front: -0.1515 },
    { place: 1.05, girth: { ballOfFootCircumference: 0.7887 }, ratio: 0.4217, square: 0.0416, side: -0.2878, front: -0.3502 },
  ],
  swellings: {
    heelPad: { place: -0.253, direction: 272.9, height: 0.2636, above: 0.097, below: 0.302, width: 86.1 },
    calcaneus: { place: -0.264, direction: 214.9, height: 0.1097, above: 0.137, below: 0.226, width: 52 },
    archHollow: { place: 0.353, direction: 305.3, height: -0.1729, above: 0.258, below: 0.22, width: 40.6 },
    lateralBorder: { place: 0.488, direction: 206.7, height: 0.4248, above: 0.489, below: 0.474, width: 23.2 },
    instep: { place: 0.214, direction: 80.9, height: 0.5501, above: 0.368, below: 0.429, width: 37.1 },
    navicular: { place: 0.186, direction: 8.1, height: 0.3202, above: 0.174, below: 0.16, width: 43.6 },
    halluxBall: { place: 0.974, direction: 335.5, height: 0.1708, above: 0.255, below: 0.163, width: 19.1 },
    littleBall: { place: 1.012, direction: 190.1, height: 0.5062, above: 0.255, below: 0.082, width: 18.2 },
    metatarsalPad: { place: 1.049, direction: 257.1, height: 0.1411, above: 0.187, below: 0.147, width: 115.4 },
    peronealTubercle: { place: 0.155, direction: 174.7, height: 0.0914, above: 0.133, below: 0.177, width: 17.4 },
    halluxTendon: { place: 0.637, direction: 44.8, height: 0.1453, above: 0.124, below: 0.37, width: 30.6 },
    dorsumSide: { place: 0.79, direction: 193.2, height: 0.256, above: 0.287, below: 0.291, width: 17 },
  },
  reach: { from: -0.36, root: -0.36, to: 1.2, depth: 0, near: 0, round: [{ from: 0, to: -0.345, power: 2.4 }, { from: 0.98, to: 1.2, power: 2.5 }], lean: { from: 0.45, to: 1 } },
};
