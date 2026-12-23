import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Arm from the breastbone to the wrist round the clavicle, the humerus and the forearm.
 *
 * ESTIMATE: the places are those of the named muscles and bones. The shares
 * were fitted to the skin of one woman and stand for every adult until more
 * bodies are fitted.
 */
export const HUMAN_ARM_FORM: IHumanLimbForm = {
  stations: [
    { place: 0.348, girth: { axillaryArmCircumference: 0.9073 }, ratio: 2.3802, square: -0.0799, side: -0.3148, front: -0.3988 },
    { place: 0.548, girth: { axillaryArmCircumference: 1.1938 }, ratio: 0.9435, square: 0.1426, side: 0.1886, front: -0.4841 },
    { place: 0.815, girth: { axillaryArmCircumference: 1.8628 }, ratio: 0.6647, square: 0.0784, side: 0.3788, front: -0.0463 },
    { place: 1.004, girth: { axillaryArmCircumference: 1.576 }, ratio: 0.5082, square: 0.2335, side: 0.0019, front: -0.0361 },
    { place: 1.18, girth: { axillaryArmCircumference: 1 }, ratio: 0.6239, square: 0.1244, side: -0.5948, front: 0.0626 },
    { place: 1.36, girth: { axillaryArmCircumference: 0.5066, upperArmCircumference: 0.4805 }, ratio: 0.8993, square: 0.0103, side: -0.114, front: -0.0441 },
    { place: 1.55, girth: { upperArmCircumference: 1 }, ratio: 1.031, square: -0.0212, side: 0.0431, front: -0.1215 },
    { place: 1.998, girth: { elbowCircumference: 1 }, ratio: 1.1261, square: 0.0015, side: 0.0342, front: -0.3004 },
    { place: 2.248, girth: { forearmCircumference: 1 }, ratio: 0.9998, square: -0.0296, side: 0.0823, front: -0.4082 },
    { place: 2.95, girth: { wristCircumference: 1 }, ratio: 1.0412, square: 0.0729, side: 0.0435, front: -0.2574 },
  ],
  swellings: {
    acromion: { place: 0.93, direction: 357.6, height: 0.4488, above: 0.129, below: 0.146, width: 34.9 },
    deltoidFront: { place: 0.998, direction: 61.5, height: 0.3993, above: 0.184, below: 0.122, width: 23.6 },
    deltoid: { place: 1.234, direction: 357.7, height: 0.3218, above: 0.113, below: 0.114, width: 73.4 },
    deltoidBack: { place: 0.975, direction: 316.9, height: 0.3747, above: 0.366, below: 0.146, width: 18.5 },
    pectoralFold: { place: 1.103, direction: 135.1, height: -0.0106, above: 0.128, below: 0.056, width: 31.1 },
    armpitHollow: { place: 1.161, direction: 202, height: 0.0285, above: 0.046, below: 0.098, width: 34 },
    latissimusFold: { place: 1.148, direction: 259.8, height: 0.2188, above: 0.218, below: 0.118, width: 42.6 },
    triceps: { place: 1.439, direction: 331.6, height: 0.2604, above: 0.256, below: 0.691, width: 42.7 },
    biceps: { place: 1.631, direction: 63.7, height: 0.122, above: 0.185, below: 0.165, width: 50.9 },
    brachialis: { place: 1.877, direction: 43.8, height: 0.1634, above: 0.181, below: 0.136, width: 37.6 },
    olecranon: { place: 1.996, direction: 294.8, height: 0.274, above: 0.197, below: 0.081, width: 36.7 },
    medialEpicondyle: { place: 1.983, direction: 200.6, height: 0.0478, above: 0.114, below: 0.149, width: 25.8 },
    lateralEpicondyle: { place: 1.976, direction: 358.5, height: 0.0817, above: 0.109, below: 0.103, width: 27.9 },
    cubitalGroove: { place: 2.019, direction: 255.9, height: -0.2066, above: 0.078, below: 0.07, width: 21.4 },
    olecranonHollow: { place: 2.022, direction: 306, height: -0.0502, above: 0.055, below: 0.044, width: 12.2 },
    bicepsTendon: { place: 2.08, direction: 90, height: 0.2591, above: 0.124, below: 0.18, width: 36.6 },
    elbowHollow: { place: 2.048, direction: 87.1, height: -0.8776, above: 0.181, below: 0.209, width: 57.1 },
    brachioradialis: { place: 2.173, direction: 44.2, height: 0.2227, above: 0.117, below: 0.278, width: 53.5 },
    extensors: { place: 2.124, direction: 324.6, height: 0.2202, above: 0.104, below: 0.404, width: 40.8 },
    flexors: { place: 2.148, direction: 126.2, height: 0.4505, above: 0.149, below: 0.507, width: 53.9 },
    flexorUlnaris: { place: 2.244, direction: 232.9, height: 0.0659, above: 0.1, below: 0.328, width: 35.4 },
    ulnarCrest: { place: 2.038, direction: 262.7, height: 0.2979, above: 0.089, below: 0.136, width: 30.3 },
    extensorBorder: { place: 2.733, direction: 293.6, height: 0.1277, above: 0.43, below: 0.197, width: 38.8 },
    wristTendons: { place: 2.905, direction: 102.3, height: 0.3955, above: 0.27, below: 0.093, width: 36.3 },
    ulnarStyloid: { place: 2.925, direction: 236.9, height: 0.0858, above: 0.081, below: 0.07, width: 24.7 },
    radialStyloid: { place: 2.941, direction: 52.4, height: 0.1264, above: 0.086, below: 0.07, width: 42.4 },
    deltopectoralGroove: { place: 0.995, direction: 72.3, height: -0.1086, above: 0.103, below: 0.104, width: 17.9 },
    pectoralTendon: { place: 1.027, direction: 95.8, height: 0.3257, above: 0.133, below: 0.222, width: 40 },
    teresMajor: { place: 0.851, direction: 290.1, height: 0.3649, above: 0.325, below: 0.397, width: 51.5 },
  },
  reach: { from: 0.298, root: 0.497, to: 2.9, depth: 0.277, near: 0.104, band: { from: 0.497, to: 0.892, past: 0.189, late: 0.288 } },
};
