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
    { place: -0.261, girth: { ballOfFootCircumference: 0.87 }, ratio: 1.3699, square: 0.158, side: -0.2903, front: -0.1494 },
    { place: -0.043, girth: { ballOfFootCircumference: 0.9289 }, ratio: 1.0254, square: 0.1909, side: -0.2587, front: -0.0491 },
    { place: 0.173, girth: { ballOfFootCircumference: 1.1111 }, ratio: 1.1535, square: 0.0605, side: -0.0923, front: 0.1264 },
    { place: 0.413, girth: { ballOfFootCircumference: 1.0288 }, ratio: 0.8833, square: 0.0069, side: -0.0738, front: 0.1478 },
    { place: 0.664, girth: { ballOfFootCircumference: 0.9863 }, ratio: 0.7394, square: -0.0404, side: -0.0707, front: 0.0911 },
    { place: 0.916, girth: { ballOfFootCircumference: 1 }, ratio: 0.5098, square: -0.0186, side: 0.0659, front: -0.0576 },
    { place: 1.098, girth: { ballOfFootCircumference: 0.7225 }, ratio: 0.4638, square: -0.0114, side: -0.225, front: -0.1996 },
  ],
  swellings: {
    heelPad: { place: -0.277, direction: 281.7, height: 0.2529, above: 0.118, below: 0.372, width: 78.7 },
    calcaneus: { place: -0.324, direction: 212.2, height: 0.1601, above: 0.156, below: 0.294, width: 45.3 },
    archHollow: { place: 0.274, direction: 296.2, height: -0.1476, above: 0.224, below: 0.224, width: 39.3 },
    lateralBorder: { place: 0.421, direction: 214.2, height: 0.4162, above: 0.505, below: 0.422, width: 23.2 },
    instep: { place: 0.217, direction: 81, height: 0.4624, above: 0.313, below: 0.269, width: 35.1 },
    navicular: { place: 0.099, direction: 18.3, height: 0.1095, above: 0.222, below: 0.141, width: 38.7 },
    halluxBall: { place: 0.97, direction: 330.3, height: 0.103, above: 0.361, below: 0.194, width: 21.6 },
    littleBall: { place: 1.009, direction: 188.1, height: 0.6376, above: 0.28, below: 0.121, width: 17.6 },
    metatarsalPad: { place: 0.937, direction: 239.3, height: -0.0286, above: 0.226, below: 0.076, width: 116.8 },
    peronealTubercle: { place: 0.021, direction: 183.4, height: 0.0789, above: 0.195, below: 0.201, width: 17.2 },
    halluxTendon: { place: 0.583, direction: 57.8, height: 0.1569, above: 0.133, below: 0.343, width: 33.8 },
    dorsumSide: { place: 0.725, direction: 199.3, height: 0.413, above: 0.306, below: 0.346, width: 16.8 },
  },
  reach: { from: -0.36, root: -0.36, to: 1.257, depth: 0, near: 0, round: [{ from: -0.043, to: -0.42, power: 2.4 }, { from: 1.024, to: 1.257, power: 2.5 }], lean: { from: 0.446, to: 1.045 } },
};
