import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Head from the root of the neck through the skull to the vertex. The lids, the red of the lips and the ears are parts of their own.
 *
 * ESTIMATE: the places are those of the named muscles and bones. The shares
 * were fitted to the skin of one woman and stand for every adult until more
 * bodies are fitted. Beside the base of the skull the stations lie close together
 * behind, where the sections meet, so what shapes the face there would fold the
 * back of the head. Their depth behind the bones is the one with which the nape
 * bends least on its way into the occiput.
 */
export const HUMAN_HEAD_FORM: IHumanLimbForm = {
  stations: [
    { place: -0.1, girth: { neckCircumference: 1.113 }, ratio: 0.714, square: -0.033, side: 0, front: 0.026 },
    { place: 0.35, girth: { neckCircumference: 1.016 }, ratio: 0.87, square: -0.003, side: 0, front: 0.159 },
    { place: 0.8, girth: { neckCircumference: 0.96 }, ratio: 0.97, square: -0.057, side: 0, front: 0.167 },
    { place: 1, girth: { neckCircumference: 0.75, headCircumference: 0.16 }, ratio: 1.11, square: -0.095, side: 0, front: 0.195 },
    { place: 1.12, girth: { neckCircumference: 0.44, headCircumference: 0.34 }, ratio: 1.32, square: -0.06, side: 0, front: 0.228 },
    { place: 1.25, girth: { headCircumference: 0.708 }, ratio: 1.58, square: -0.009, side: 0, front: 0.268 },
    { place: 1.38, girth: { headCircumference: 0.774 }, ratio: 1.367, square: -0.137, side: 0, front: 0.202, behind: 1.015 },
    { place: 1.52, girth: { headCircumference: 0.83 }, ratio: 1.33, square: -0.107, side: 0, front: 0.148, behind: 1.069 },
    { place: 1.68, girth: { headCircumference: 0.928 }, ratio: 1.484, square: 0.023, side: 0, front: 0.118, behind: 1.119 },
    { place: 1.85, girth: { headCircumference: 0.981 }, ratio: 1.547, square: 0.17, side: 0, front: 0.079, behind: 1.185 },
    { place: 2, girth: { headCircumference: 0.966 }, ratio: 1.35, square: 0.129, side: 0, front: 0.083, behind: 1.097 },
    { place: 2.15, girth: { headCircumference: 0.99 }, ratio: 1.193, square: 0.072, side: 0, front: 0.083, behind: 1.004 },
    { place: 2.35, girth: { headCircumference: 1.02 }, ratio: 1.14, square: 0.07, side: 0, front: 0.11, behind: 1.04 },
    { place: 2.6, girth: { headCircumference: 1.02 }, ratio: 1.15, square: 0.085, side: 0, front: 0.145, behind: 1.04 },
    { place: 2.82, girth: { headCircumference: 0.96 }, ratio: 1.1, square: 0.06, side: 0, front: 0.075, behind: 1.04 },
  ],
  swellings: {
    nasion: { place: 2.073, direction: 90, height: -0.1, above: 0.05, below: 0.07, width: 7.6 },
    browRidge: { place: 2.192, direction: 73.3, height: 0.065, above: 0.066, below: 0.085, width: 14.5, paired: true },
    browTail: { place: 2.119, direction: 55.5, height: 0.077, above: 0.063, below: 0.061, width: 11.5, paired: true },
    eyeSocket: { place: 2.058, direction: 62.2, height: -0.13, above: 0.066, below: 0.119, width: 20.9, paired: true },
    innerSocket: { place: 2.036, direction: 76.9, height: -0.075, above: 0.055, below: 0.09, width: 9.5, paired: true },
    lidFold: { place: 2.183, direction: 58.6, height: 0.025, above: 0.038, below: 0.059, width: 9.4, paired: true },
    noseBridge: { place: 2.002, direction: 90, height: 0.083, above: 0.103, below: 0.113, width: 6.9 },
    noseTip: { place: 1.885, direction: 90, height: 0.187, above: 0.076, below: 0.065, width: 7.9 },
    noseSide: { place: 1.948, direction: 78.9, height: 0.023, above: 0.075, below: 0.081, width: 3.3, paired: true },
    ala: { place: 1.829, direction: 79.8, height: 0.1, above: 0.029, below: 0.034, width: 1.9, paired: true },
    alarCrease: { place: 1.845, direction: 78.4, height: -0.034, above: 0.047, below: 0.105, width: 2.7, paired: true },
    columella: { place: 1.835, direction: 90, height: 0.07, above: 0.034, below: 0.028, width: 3 },
    softTriangle: { place: 1.86, direction: 82.2, height: 0.086, above: 0.049, below: 0.031, width: 2.5, paired: true },
    philtralColumn: { place: 1.809, direction: 85.6, height: 0.058, above: 0.032, below: 0.034, width: 2, paired: true },
    // Vermilion red is sculpted as a separate part by `drawHumanLips` and sunk behind it by `drawHumanHead`;
    // keeping a base-tube vermilion mound between `labraleInferius` and `labraleSuperius` causes TPS overhang
    // folds across the lower lip border whenever a person's vermilion height is smaller than the reference.
    nasolabialFold: { place: 1.775, direction: 73.9, height: -0.041, above: 0.119, below: 0.122, width: 10, paired: true },
    mentolabialSulcus: { place: 1.573, direction: 90, height: -0.061, above: 0.086, below: 0.038, width: 12.6 },
    chin: { place: 1.431, direction: 90, height: 0.049, above: 0.104, below: 0.125, width: 8.4 },
    chinSide: { place: 1.329, direction: 79.3, height: 0.044, above: 0.127, below: 0.065, width: 8.4, paired: true },
    jawline: { place: 1.413, direction: 42.4, height: 0.113, above: 0.147, below: 0.257, width: 26.1, paired: true },
    gonialAngle: { place: 1.218, direction: 350.3, height: 0.28, above: 0.199, below: 0.152, width: 26.9, paired: true },
    cheekbone: { place: 1.86, direction: 50, height: 0.155, above: 0.226, below: 0.135, width: 21.0, paired: true },
    zygomaticArch: { place: 1.885, direction: 3.7, height: 0.173, above: 0.214, below: 0.177, width: 27.2, paired: true },
    buccalHollow: { place: 1.618, direction: 52, height: -0.068, above: 0.191, below: 0.152, width: 22.0, paired: true },
    tearTrough: { place: 1.978, direction: 68.2, height: -0.071, above: 0.084, below: 0.078, width: 12.3, paired: true },
    temple: { place: 2.191, direction: 24.6, height: -0.022, above: 0.126, below: 0.084, width: 26.8, paired: true },
    frontalEminence: { place: 2.413, direction: 75.8, height: 0.165, above: 0.24, below: 0.331, width: 24.0, paired: true },
    parietalEminence: { place: 2.591, direction: 356.7, height: 0.172, above: 0.247, below: 0.412, width: 34.3, paired: true },
    occiput: { place: 2.313, direction: 270, height: 0.109, above: 0.427, below: 0.197, width: 27.8 },
    nuchalHollow: { place: 1.412, direction: 267.3, height: -0.142, above: 0.242, below: 0.218, width: 24.1 },
    trapezius: { place: 1.012, direction: 304.7, height: 0.175, above: 0.224, below: 0.357, width: 29.8, paired: true },
    mastoid: { place: 1.649, direction: 332.5, height: 0.149, above: 0.145, below: 0.341, width: 13.6, paired: true },
    retromandibularHollow: { place: 1.612, direction: 340.1, height: -0.176, above: 0.126, below: 0.167, width: 20.6, paired: true },
    submentalHollow: { place: 1.158, direction: 90, height: -0.249, above: 0.139, below: 0.038, width: 37.9 },
    larynx: { place: 0.687, direction: 90, height: 0.066, above: 0.363, below: 0.146, width: 15.7 },
    sternomastoid: { place: 0.815, direction: 22.4, height: 0.055, above: 0.294, below: 0.45, width: 20.9, paired: true },
    sagittal: { place: 2.886, direction: 270, height: 0.151, above: 0.331, below: 0.053, width: 101.8 },
    frontalSlope: { place: 2.68, direction: 90, height: 0.195, above: 0.22, below: 0.26, width: 42.0 },
    scm: { place: 0.233, direction: 335.8, height: 0.172, above: 0.261, below: 0.309, width: 21.8, paired: true },
    mandibularNotch: { place: 1.39, direction: 359.1, height: -0.142, above: 0.159, below: 0.129, width: 19, paired: true },
    supraalarCrease: { place: 1.89, direction: 80.8, height: -0.024, above: 0.026, below: 0.057, width: 2.6, paired: true },
    tipDome: { place: 1.868, direction: 86.3, height: 0.058, above: 0.031, below: 0.046, width: 3.4, paired: true },
  },
  reach: { from: -0.12, root: -0.12, to: 3, depth: 0, round: [{ from: 2.52, to: 3, power: 2 }] },
};
