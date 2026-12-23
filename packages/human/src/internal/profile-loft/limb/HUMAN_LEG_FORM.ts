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
    { place: -0.117, girth: { hipCircumference: 0.7204 }, ratio: 0.9512, square: 0.0394, side: 0.2147, front: 0.0444 },
    { place: 0.006, girth: { hipCircumference: 0.6935 }, ratio: 0.9563, square: 0.0514, side: 0.0817, front: -0.0016 },
    { place: 0.107, girth: { hipCircumference: 0.6778 }, ratio: 1.0473, square: -0.0149, side: 0.0002, front: 0.0606 },
    { place: 0.252, girth: { thighCircumference: 1 }, ratio: 1.2119, square: -0.0273, side: -0.0276, front: 0.1326 },
    { place: 0.905, girth: { lowerThighCircumference: 1 }, ratio: 1.1925, square: 0.0419, side: 0.0776, front: 0.1657 },
    { place: 1.029, girth: { kneeCircumference: 1 }, ratio: 1.2765, square: 0.0698, side: -0.0818, front: -0.0117 },
    { place: 1.311, girth: { calfCircumference: 1 }, ratio: 1.3364, square: 0.0439, side: -0.5383, front: -0.254 },
    { place: 1.876, girth: { ankleCircumference: 1 }, ratio: 1.3082, square: 0.0318, side: 0.022, front: -0.0425 },
    { place: 1.962, girth: { ankleCircumference: 1.0497 }, ratio: 1.419, square: -0.0001, side: 0.0922, front: 0.0386 },
    { place: 2.039, girth: { ankleCircumference: 1.1733 }, ratio: 1.6499, square: -0.0368, side: 0.0649, front: -0.0631 },
    { place: 2.103, girth: { ankleCircumference: 0.8903 }, ratio: 2.0121, square: 0.1055, side: 0.0768, front: -0.6679 },
  ],
  swellings: {
    buttock: { place: 0.156, direction: 304.6, height: 0.2952, above: 0.248, below: 0.067, width: 50 },
    trochanter: { place: 0.272, direction: 349.1, height: 0.1049, above: 0.047, below: 0.044, width: 42.7 },
    groin: { place: -0.175, direction: 119.6, height: -0.1753, above: 0.225, below: 0.183, width: 29 },
    adductors: { place: 0.293, direction: 212, height: 0.2907, above: 0.183, below: 0.36, width: 44.9 },
    rectusFemoris: { place: 0.327, direction: 126.6, height: 0.335, above: 0.544, below: 0.382, width: 44.9 },
    hamstrings: { place: 0.575, direction: 304.8, height: 0.0948, above: 0.187, below: 0.18, width: 38.9 },
    vastusLateralis: { place: 0.354, direction: 337.4, height: 0.2378, above: 0.075, below: 0.239, width: 49.3 },
    vastusMedialis: { place: 0.58, direction: 166.3, height: 0.2368, above: 0.544, below: 0.3, width: 39.3 },
    semimembranosus: { place: 0.688, direction: 239.7, height: 0.1716, above: 0.229, below: 0.192, width: 49.5 },
    patella: { place: 0.985, direction: 79.4, height: 0.3463, above: 0.114, below: 0.137, width: 36.5 },
    patellarHollowMedial: { place: 1.029, direction: 140.7, height: -0.0712, above: 0.128, below: 0.116, width: 25.1 },
    patellarHollowLateral: { place: 0.974, direction: 63, height: -0.2183, above: 0.117, below: 0.073, width: 33 },
    patellarLigament: { place: 1.153, direction: 105.2, height: -0.3859, above: 0.056, below: 0.095, width: 30 },
    tibialTuberosity: { place: 1.151, direction: 101.3, height: 0.2779, above: 0.054, below: 0.084, width: 23.9 },
    tibialHollow: { place: 1.186, direction: 123.5, height: 0.0861, above: 0.227, below: 0.085, width: 23.5 },
    poplitealHollow: { place: 1.063, direction: 302.4, height: -0.1288, above: 0.138, below: 0.065, width: 24.9 },
    semitendinosus: { place: 0.926, direction: 204.3, height: 0.079, above: 0.181, below: 0.169, width: 16.1 },
    bicepsFemoris: { place: 0.983, direction: 341.4, height: 0.2062, above: 0.164, below: 0.096, width: 38.5 },
    medialCondyle: { place: 0.992, direction: 184.5, height: 0.099, above: 0.123, below: 0.088, width: 19.5 },
    lateralCondyle: { place: 1.079, direction: 7.1, height: 0.2211, above: 0.122, below: 0.136, width: 30.5 },
    gastrocnemiusMedial: { place: 1.218, direction: 209.1, height: 0.1185, above: 0.156, below: 0.205, width: 61.6 },
    gastrocnemiusLateral: { place: 1.347, direction: 305.3, height: 0.3657, above: 0.275, below: 0.173, width: 63.3 },
    peroneal: { place: 1.441, direction: 355.6, height: 0.4945, above: 0.288, below: 0.344, width: 46.4 },
    shin: { place: 1.515, direction: 130.9, height: -0.0629, above: 0.218, below: 0.191, width: 34.6 },
    soleus: { place: 1.541, direction: 292.2, height: 0.1126, above: 0.118, below: 0.406, width: 40.9 },
    achilles: { place: 1.969, direction: 271.5, height: 0.3389, above: 0.074, below: 0.073, width: 17.5 },
    achillesGrooveMedial: { place: 1.892, direction: 219.1, height: -0.173, above: 0.181, below: 0.056, width: 42.5 },
    achillesGrooveLateral: { place: 2.006, direction: 293.2, height: -0.621, above: 0.104, below: 0.095, width: 72.2 },
    ankleHollow: { place: 1.957, direction: 25.4, height: -0.6846, above: 0.297, below: 0.091, width: 124.8 },
    medialMalleolus: { place: 1.794, direction: 160.2, height: 0.0666, above: 0.071, below: 0.047, width: 37.3 },
    lateralMalleolus: { place: 1.984, direction: 351.9, height: 0.2854, above: 0.053, below: 0.043, width: 49.1 },
    tensorFasciae: { place: 0.226, direction: 45.9, height: 0.1566, above: 0.122, below: 0.286, width: 38.4 },
    thighBack: { place: 0.104, direction: 273.3, height: 0.3675, above: 0.311, below: 0.141, width: 41.3 },
    glutealFold: { place: 0.155, direction: 274.6, height: -0.1755, above: 0.127, below: 0.049, width: 28.7 },
  },
  reach: { from: -0.236, root: -0.15, to: 2.122, depth: 0.221, near: 0.083, band: { from: -0.15, to: 0.029, past: 0.157, late: 0.334 } },
};
