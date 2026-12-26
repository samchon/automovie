import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Head from the root of the neck through the skull to the vertex. The lids, the red of the lips and the ears are parts of their own.
 *
 * ESTIMATE: the places are those of the named muscles and bones. The shares
 * were fitted to the skin of one woman and stand for every adult until more
 * bodies are fitted. The stations end below the vault. `layHumanSkull` lays it on a
 * person, and with it the whole back of the head and the neck, where the sections lie so
 * close together that what shapes the face there would fold it.
 *
 * The vault is one ellipsoid: from its widest place on it closes as an ellipse over the
 * vertex. Seen from the side its half ellipse stands on the line from the glabella to the
 * opisthocranion, which is level here. Seen from the front it stands on the breadth of the
 * head. Below the opisthocranion the skin goes on as a quarter ellipse towards the nape
 * point, 0.82 of the length behind the glabella and 0.41 of it below the line.
 *
 * @reference Robbins (1983), "Anthropometry of Motor Vehicle Occupants", UMTRI-83-53-2 tables 4 and 9 and
 *   UMTRI-83-53-3 tables 1, 2, 11 and 12: surfaces fitted to the measures of a small woman, a middle
 *   man and a large man. The woman's follows both ellipses, to 4 mm from the side and to 2 mm from the
 *   front. The opisthocranion lies 27, 2 and 10 mm above the glabella on them. Three bodies tell no
 *   difference between the sexes.
 */
export const HUMAN_HEAD_FORM: IHumanLimbForm = {
  stations: [
    { place: -0.1, girth: { neckCircumference: 1.08 }, ratio: 0.72, square: -0.02, side: 0, front: 0.03 },
    { place: 0.35, girth: { neckCircumference: 1 }, ratio: 0.86, square: 0, side: 0, front: 0.14 },
    { place: 0.8, girth: { neckCircumference: 1 }, ratio: 0.95, square: -0.04, side: 0, front: 0.15 },
    { place: 1, girth: { neckCircumference: 0.95 }, ratio: 1.04, square: -0.05, side: 0, front: 0.18 },
    // The jaw stands before the bones, the more so the nearer to the chin.
    { place: 1.12, girth: { neckCircumference: 0.65, headCircumference: 0.26 }, ratio: 1.26, square: -0.05, side: 0, front: 0.315 },
    { place: 1.25, girth: { headCircumference: 0.7 }, ratio: 1.56, square: -0.009, side: 0, front: 0.526 },
    { place: 1.38, girth: { headCircumference: 0.753 }, ratio: 1.367, square: -0.137, side: 0, front: 0.436 },
    { place: 1.52, girth: { headCircumference: 0.813 }, ratio: 1.33, square: -0.107, side: 0, front: 0.331 },
    // The bones turn from the neck into the skull here, so the back needs a section between its neighbours, whose shares lie on theirs.
    { place: 1.6, girth: { headCircumference: 0.8695 }, ratio: 1.398, square: -0.049, side: 0, front: 0.285 },
    { place: 1.68, girth: { headCircumference: 0.924 }, ratio: 1.484, square: 0.023, side: 0, front: 0.241 },
    { place: 1.85, girth: { headCircumference: 0.965 }, ratio: 1.547, square: 0.17, side: 0, front: 0.122 },
    { place: 2, girth: { headCircumference: 0.945 }, ratio: 1.35, square: 0.129, side: 0, front: 0.083 },
    { place: 2.15, girth: { headCircumference: 0.973 }, ratio: 1.223, square: 0.072, side: 0, front: 0.1025 },
  ],
  swellings: {
    // The root of the nose lies 2.0 mm behind the glabella in women and 2.7 in men (Gordon et al. 1989), hardly a hollow.
    nasion: { place: 2.073, direction: 90, height: 0.02, above: 0.05, below: 0.07, width: 7.6 },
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
    philtralDimple: { place: 1.78, direction: 90, height: -0.035, above: 0.04, below: 0.04, width: 3.5 },
    // Vermilion red is sculpted as a separate part by `drawHumanLips` and sunk behind it by `drawHumanHead`;
    // keeping a base-tube vermilion mound between `labraleInferius` and `labraleSuperius` causes TPS overhang
    // folds across the lower lip border whenever a person's vermilion height is smaller than the reference.
    nasolabialFold: { place: 1.775, direction: 73.9, height: -0.041, above: 0.119, below: 0.122, width: 10, paired: true },
    mentolabialSulcus: { place: 1.573, direction: 90, height: -0.061, above: 0.086, below: 0.038, width: 12.6 },
    chin: { place: 1.431, direction: 90, height: 0.062, above: 0.104, below: 0.11, width: 8.5 },
    chinSide: { place: 1.329, direction: 79.3, height: 0.005, above: 0.127, below: 0.11, width: 11.0, paired: true },
    jawline: { place: 1.413, direction: 42.4, height: 0.075, above: 0.147, below: 0.2, width: 26.1, paired: true },
    gonialAngle: { place: 1.316, direction: 350.3, height: 0.13, above: 0.21, below: 0.17, width: 34.0, paired: true },
    cheekbone: { place: 1.86, direction: 50, height: 0.105, above: 0.226, below: 0.22, width: 30.0, paired: true },
    zygomaticArch: { place: 1.885, direction: 3.7, height: 0.173, above: 0.214, below: 0.177, width: 27.2, paired: true },
    buccalHollow: { place: 1.618, direction: 52, height: -0.018, above: 0.191, below: 0.152, width: 28.0, paired: true },
    tearTrough: { place: 1.978, direction: 68.2, height: -0.032, above: 0.084, below: 0.078, width: 12.3, paired: true },
    temple: { place: 2.191, direction: 24.6, height: -0.022, above: 0.126, below: 0.084, width: 26.8, paired: true },
    nuchalHollow: { place: 1.412, direction: 267.3, height: -0.06, above: 0.242, below: 0.218, width: 24.1 },
    trapezius: { place: 1.012, direction: 304.7, height: 0.05, above: 0.224, below: 0.357, width: 29.8, paired: true },
    mastoid: { place: 1.649, direction: 332.5, height: 0.149, above: 0.145, below: 0.341, width: 13.6, paired: true },
    retromandibularHollow: { place: 1.612, direction: 340.1, height: -0.06, above: 0.24, below: 0.24, width: 28.0, paired: true },
    submentalHollow: { place: 1.158, direction: 90, height: -0.15, above: 0.18, below: 0.15, width: 34.0 },
    sternomastoid: { place: 0.815, direction: 22.4, height: 0.02, above: 0.294, below: 0.45, width: 20.9, paired: true },
    scm: { place: 0.233, direction: 335.8, height: 0.04, above: 0.261, below: 0.309, width: 21.8, paired: true },
    mandibularNotch: { place: 1.488, direction: 359.1, height: -0.025, above: 0.16, below: 0.14, width: 22.0, paired: true },
    supraalarCrease: { place: 1.89, direction: 80.8, height: -0.024, above: 0.026, below: 0.057, width: 2.6, paired: true },
    tipDome: { place: 1.868, direction: 86.3, height: 0.058, above: 0.031, below: 0.046, width: 3.4, paired: true },
  },
  reach: { from: -0.12, root: -0.12, to: 3, depth: 0, round: [{ from: 2.306, to: 3, power: 2 }] },
};
