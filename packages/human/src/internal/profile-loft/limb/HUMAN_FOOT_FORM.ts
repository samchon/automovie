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
    { place: -0.261, girth: { ballOfFootCircumference: 0.8023 }, ratio: 1.1714, square: 0.15, side: -0.3951, front: -0.3574 },
    { place: -0.043, girth: { ballOfFootCircumference: 0.9049 }, ratio: 0.9208, square: 0.15, side: -0.29, front: -0.1788 },
    { place: 0.173, girth: { ballOfFootCircumference: 1.0894 }, ratio: 0.9233, square: 0.0652, side: -0.1487, front: -0.0632 },
    { place: 0.413, girth: { ballOfFootCircumference: 1.0259 }, ratio: 0.7871, square: 0.0365, side: -0.1113, front: 0.0251 },
    { place: 0.664, girth: { ballOfFootCircumference: 0.9796 }, ratio: 0.671, square: 0.035, side: -0.1411, front: 0.0498 },
    { place: 0.916, girth: { ballOfFootCircumference: 1 }, ratio: 0.6087, square: 0.1444, side: 0.0129, front: 0.0855 },
    { place: 1.098, girth: { ballOfFootCircumference: 0.6462 }, ratio: 0.6248, square: 0.1301, side: -0.1897, front: -0.3147 },
  ],
  swellings: {
    heelPad: { place: -0.2877, direction: 280.0605, height: 0.3739, above: 0.11, below: 0.4146, width: 124.6549 },
    calcaneus: { place: -0.1275, direction: 211.5058, height: 0.1512, above: 0.1952, below: 0.2376, width: 30.6101 },
    archHollow: { place: 0.3109, direction: 308.4539, height: -0.16, above: 0.2335, below: 0.2502, width: 56.515 },
    lateralBorder: { place: 0.4155, direction: 210.8379, height: 0.3165, above: 0.4509, below: 0.4404, width: 22.8313 },
    instep: { place: 0.1691, direction: 81.6794, height: 0.722, above: 0.2463, below: 0.3461, width: 42.9267 },
    navicular: { place: 0.1506, direction: 0.1316, height: 0.0956, above: 0.1529, below: 0.311, width: 24.0476 },
    halluxBall: { place: 0.974, direction: 345.732, height: 0.4387, above: 0.2412, below: 0.11, width: 34.8861 },
    littleBall: { place: 1.0679, direction: 189.1244, height: 0.9158, above: 0.2641, below: 0.11, width: 21.3937 },
    metatarsalPad: { place: 0.9217, direction: 247.154, height: 0.2258, above: 0.2249, below: 0.2541, width: 84.0537 },
    peronealTubercle: { place: 0.0538, direction: 178.2551, height: 0.0649, above: 0.2912, below: 0.2369, width: 19.8823 },
    halluxTendon: { place: 0.6321, direction: 58.8666, height: 0.2015, above: 0.1636, below: 0.4451, width: 40.6194 },
    dorsumSide: { place: 0.8967, direction: 197.1114, height: 0.4996, above: 0.4594, below: 0.1537, width: 19 },
  },
  reach: { from: -0.42, root: -0.42, to: 1.257, depth: 0, near: 0, round: [{ from: -0.043, to: -0.42, power: 2.4 }, { from: 1.024, to: 1.257, power: 2.5 }], lean: { from: 0.446, to: 1.045 } },
};
