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
    { place: -0.261, girth: { ballOfFootCircumference: 0.8222 }, ratio: 1.2188, square: 0.1495, side: -0.3644, front: -0.3032 },
    { place: -0.043, girth: { ballOfFootCircumference: 0.9188 }, ratio: 0.9407, square: 0.15, side: -0.2967, front: -0.1527 },
    { place: 0.173, girth: { ballOfFootCircumference: 1.0799 }, ratio: 1.0006, square: 0.0456, side: -0.147, front: 0.0025 },
    { place: 0.413, girth: { ballOfFootCircumference: 1.0272 }, ratio: 0.845, square: 0.0084, side: -0.0866, front: 0.0922 },
    { place: 0.664, girth: { ballOfFootCircumference: 0.9792 }, ratio: 0.716, square: -0.0125, side: -0.1467, front: 0.0678 },
    { place: 0.916, girth: { ballOfFootCircumference: 1 }, ratio: 0.5993, square: 0.0456, side: 0.0494, front: -0.0203 },
    { place: 1.098, girth: { ballOfFootCircumference: 0.6793 }, ratio: 0.6699, square: 0.0812, side: -0.1387, front: -0.3478 },
  ],
  swellings: {
    heelPad: { place: -0.277, direction: 293.2, height: 0.3013, above: 0.11, below: 0.387, width: 97.5 },
    calcaneus: { place: -0.209, direction: 208.3, height: 0.1774, above: 0.157, below: 0.286, width: 41 },
    archHollow: { place: 0.307, direction: 300, height: -0.1454, above: 0.227, below: 0.225, width: 50.1 },
    lateralBorder: { place: 0.427, direction: 213.1, height: 0.3696, above: 0.463, below: 0.412, width: 23.4 },
    instep: { place: 0.17, direction: 81.2, height: 0.6032, above: 0.309, below: 0.334, width: 40.4 },
    navicular: { place: 0.143, direction: 2.2, height: 0.0987, above: 0.174, below: 0.159, width: 27.9 },
    halluxBall: { place: 0.993, direction: 340.3, height: 0.2606, above: 0.34, below: 0.129, width: 28 },
    littleBall: { place: 1.058, direction: 187.4, height: 0.9771, above: 0.253, below: 0.11, width: 19.7 },
    metatarsalPad: { place: 0.91, direction: 250.9, height: 0.0821, above: 0.279, below: 0.11, width: 126.4 },
    peronealTubercle: { place: 0.031, direction: 182.1, height: 0.0558, above: 0.225, below: 0.212, width: 20.3 },
    halluxTendon: { place: 0.628, direction: 52.9, height: 0.2055, above: 0.148, below: 0.41, width: 39.5 },
    dorsumSide: { place: 0.82, direction: 198.2, height: 0.4657, above: 0.394, below: 0.244, width: 19 },
  },
  reach: { from: -0.36, root: -0.36, to: 1.257, depth: 0, near: 0, round: [{ from: -0.043, to: -0.42, power: 2.4 }, { from: 1.024, to: 1.257, power: 2.5 }], lean: { from: 0.446, to: 1.045 } },
};
