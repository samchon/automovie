import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Foot without its toes, from the heel under the ankle to the ball round the second metatarsal.
 *
 * Among adults this skin differs little beside its girths, so all share it. ESTIMATE:
 * the places are those of the named muscles and bones, and the shares were fitted to
 * one woman.
 */
export const HUMAN_FOOT_FORM: IHumanLimbForm = {
  stations: [
    { place: -0.261, girth: { ballOfFootCircumference: 0.802 }, ratio: 1.161, square: 0.143, side: -0.39, front: -0.354 },
    { place: -0.043, girth: { ballOfFootCircumference: 0.905 }, ratio: 0.857, square: 0.143, side: -0.317, front: -0.193, calipers: ["heelBreadth"] },
    { place: 0.173, girth: { ballOfFootCircumference: 1.09 }, ratio: 0.741, square: 0.143, side: -0.228, front: -0.131 },
    { place: 0.413, girth: { ballOfFootCircumference: 1.027 }, ratio: 0.631, square: 0.143, side: -0.177, front: 0 },
    { place: 0.68, girth: { ballOfFootCircumference: 0.979 }, ratio: 0.576, square: 0.143, side: -0.204, front: 0.085 },
    { place: 0.99, girth: { ballOfFootCircumference: 1 }, ratio: 0.566, square: 0.143, side: -0.028, front: 0.064 },
    { place: 1.1, girth: { ballOfFootCircumference: 0.639 }, ratio: 0.602, square: 0.143, side: -0.203, front: -0.312 },
  ],
  swellings: {
    instep: { place: 0.183, direction: 81.4, height: 0.902, above: 0.245, below: 0.367, width: 43.8 },
    navicular: { place: 0.127, direction: 3.4, height: 0.083, above: 0.112, below: 0.34, width: 21.5 },
    archHollow: { place: 0.316, direction: 317.5, height: -0.144, above: 0.205, below: 0.228, width: 33.4 },
    fifthMetatarsalBase: { place: 0.494, direction: 207.3, height: 0.329, above: 0.328, below: 0.448, width: 23 },
    heelPad: { place: -0.284, direction: 279.4, height: 0.365, above: 0.108, below: 0.51, width: 122.6 },
    calcaneus: { place: -0.08, direction: 208.8, height: 0.225, above: 0.242, below: 0.357, width: 32 },
    abductorDigitiMinimi: { place: 0.894, direction: 196.9, height: 0.457, above: 0.368, below: 0.143, width: 19 },
    halluxBall: { place: 0.978, direction: 344.4, height: 0.406, above: 0.286, below: 0.103, width: 32.9 },
    littleBall: { place: 1.065, direction: 189.1, height: 0.926, above: 0.239, below: 0.114, width: 21.4 },
    metatarsalPad: { place: 0.853, direction: 255.1, height: 0.207, above: 0.374, below: 0.34, width: 72.2 },
    extensorTendons: { place: 0.637, direction: 55, height: 0.212, above: 0.161, below: 0.4, width: 47.6 },
  },
  reach: { from: -0.42, root: -0.42, to: 1.257, depth: 0, round: [{ from: -0.043, to: -0.42, power: 2.4 }, { from: 1.024, to: 1.257, power: 2.5 }], lean: { from: 0.446, to: 1.045 } },
};
