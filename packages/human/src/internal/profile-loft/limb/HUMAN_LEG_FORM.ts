import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Leg from the hip into the foot round the femur and the shank.
 *
 * ESTIMATE: the places are those of the named muscles and bones. The shares
 * were fitted to the skin of one woman and stand for every adult until more
 * bodies are fitted.
 */
export const HUMAN_LEG_FORM: IHumanLimbForm = {
  stations: [
    { place: -0.05, girth: { hipCircumference: 0.7205 }, ratio: 1.0209, square: -0.0043, side: 0.3352, front: -0.0774 },
    { place: 0.06, girth: { hipCircumference: 0.6914 }, ratio: 1.1556, square: 0.0214, side: 0.1397, front: -0.0754 },
    { place: 0.15, girth: { hipCircumference: 0.679 }, ratio: 1.1956, square: -0.0207, side: 0.0404, front: -0.0302 },
    { place: 0.28, girth: { thighCircumference: 1 }, ratio: 1.1773, square: -0.0251, side: 0.0657, front: 0.0603 },
    { place: 0.88, girth: { lowerThighCircumference: 1 }, ratio: 1.2785, square: 0.0474, side: 0.1998, front: 0.1375 },
    { place: 1, girth: { kneeCircumference: 1 }, ratio: 1.4188, square: 0.0795, side: 0.0296, front: 0.0198 },
    { place: 1.28, girth: { calfCircumference: 1 }, ratio: 1.3103, square: 0.0281, side: -0.479, front: -0.426 },
    { place: 1.87, girth: { ankleCircumference: 1 }, ratio: 1.2887, square: 0.016, side: 0.0686, front: -0.0494 },
    { place: 1.96, girth: { ankleCircumference: 1.0326 }, ratio: 1.3554, square: -0.0238, side: 0.1457, front: 0.0924 },
    { place: 2.04, girth: { ankleCircumference: 1.1385 }, ratio: 1.5544, square: -0.064, side: 0.0682, front: 0.0931 },
    { place: 2.11, girth: { ankleCircumference: 0.8107 }, ratio: 2.1114, square: 0.0854, side: 0.0778, front: -0.4614 },
  ],
  swellings: {
    buttock: { place: 0.165, direction: 300.4, height: 0.2077, above: 0.24, below: 0.069, width: 47.5 },
    trochanter: { place: 0.11, direction: 345, height: 0.1761, above: 0.229, below: 0.139, width: 48 },
    groin: { place: -0.04, direction: 105, height: -0.1439, above: 0.2, below: 0.13, width: 29.9 },
    adductors: { place: 0.26, direction: 210, height: 0.1624, above: 0.122, below: 0.393, width: 43.6 },
    rectusFemoris: { place: 0.34, direction: 125, height: 0.3083, above: 0.7, below: 0.407, width: 48.9 },
    hamstrings: { place: 0.549, direction: 305, height: 0.1009, above: 0.154, below: 0.18, width: 38.7 },
    vastusLateralis: { place: 0.356, direction: 339.3, height: 0.1471, above: 0.075, below: 0.169, width: 43.8 },
    vastusMedialis: { place: 0.62, direction: 168.1, height: 0.1721, above: 0.4, below: 0.272, width: 37 },
    semimembranosus: { place: 0.667, direction: 239.7, height: 0.1837, above: 0.24, below: 0.18, width: 51.2 },
    patella: { place: 0.972, direction: 80.1, height: 0.2487, above: 0.104, below: 0.115, width: 32.4 },
    patellarHollowMedial: { place: 0.998, direction: 140.4, height: -0.1406, above: 0.129, below: 0.125, width: 29.9 },
    patellarHollowLateral: { place: 0.96, direction: 60.6, height: -0.1744, above: 0.093, below: 0.074, width: 32 },
    patellarLigament: { place: 1.116, direction: 94.6, height: -0.3066, above: 0.053, below: 0.074, width: 38.1 },
    tibialTuberosity: { place: 1.12, direction: 91.4, height: 0.3484, above: 0.062, below: 0.08, width: 25.2 },
    tibialHollow: { place: 1.14, direction: 90.8, height: -0.2293, above: 0.2, below: 0.098, width: 24.6 },
    poplitealHollow: { place: 1.026, direction: 300, height: -0.1105, above: 0.13, below: 0.066, width: 24.6 },
    semitendinosus: { place: 0.893, direction: 208.7, height: 0.0734, above: 0.169, below: 0.156, width: 16.2 },
    bicepsFemoris: { place: 0.95, direction: 343.1, height: 0.2736, above: 0.168, below: 0.097, width: 41.5 },
    medialCondyle: { place: 0.939, direction: 190.1, height: 0.0898, above: 0.134, below: 0.084, width: 19.9 },
    lateralCondyle: { place: 1.06, direction: 0.2, height: 0.2034, above: 0.105, below: 0.113, width: 29.5 },
    gastrocnemiusMedial: { place: 1.233, direction: 217.7, height: 0.0964, above: 0.157, below: 0.177, width: 57.6 },
    gastrocnemiusLateral: { place: 1.302, direction: 320.5, height: 0.4313, above: 0.253, below: 0.219, width: 62.4 },
    peroneal: { place: 1.435, direction: 5, height: 0.4806, above: 0.283, below: 0.297, width: 46.9 },
    shin: { place: 1.44, direction: 83.3, height: 0.1709, above: 0.211, below: 0.183, width: 37.7 },
    soleus: { place: 1.507, direction: 305, height: 0.0804, above: 0.13, below: 0.36, width: 38.1 },
    achilles: { place: 1.909, direction: 272.2, height: 0.2178, above: 0.062, below: 0.199, width: 19.7 },
    achillesGrooveMedial: { place: 1.855, direction: 221.9, height: -0.0964, above: 0.197, below: 0.064, width: 38.1 },
    achillesGrooveLateral: { place: 1.977, direction: 303.7, height: -0.6484, above: 0.114, below: 0.126, width: 64 },
    ankleHollow: { place: 1.903, direction: 39.2, height: -0.5073, above: 0.195, below: 0.12, width: 78.1 },
    medialMalleolus: { place: 1.79, direction: 156.3, height: 0.0277, above: 0.064, below: 0.043, width: 36.4 },
    lateralMalleolus: { place: 1.986, direction: 334.7, height: 0.1281, above: 0.07, below: 0.05, width: 35.1 },
    tensorFasciae: { place: 0.2, direction: 43.1, height: 0.1836, above: 0.099, below: 0.2, width: 37.8 },
    thighBack: { place: 0.2, direction: 292, height: 0.2126, above: 0.2, below: 0.1, width: 46.2 },
    glutealFold: { place: 0.188, direction: 279.2, height: -0.069, above: 0.08, below: 0.036, width: 21.6 },
  },
  reach: {
    from: -0.16, root: -0.08, to: 2.13, depth: 0.221, near: 0.083,
    band: { from: -0.08, to: 0.08, past: 0.14, late: 0.3 },
  },
};
