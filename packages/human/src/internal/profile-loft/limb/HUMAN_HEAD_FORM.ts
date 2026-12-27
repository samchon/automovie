import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Head from the root of the neck through the skull to the vertex. The nose, the lids, the red of the lips and the ears are parts of their own.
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
    // The sections of the face are plain ellipses before the bones. A share that changed from one to the next would lie as a border across the cheek.
    // So would the mouth if a whole section stood out for it. From the chin to the upper lip their fronts lie on one straight line.
    { place: 1.25, girth: { headCircumference: 0.7 }, ratio: 1.56, square: -0.009, squareAhead: 0, side: 0, front: 0.526 },
    { place: 1.38, girth: { headCircumference: 0.781 }, ratio: 1.454, square: -0.137, squareAhead: 0, side: 0, front: 0.421 },
    { place: 1.52, girth: { headCircumference: 0.858 }, ratio: 1.459, square: -0.107, squareAhead: 0, side: 0, front: 0.314 },
    // The bones turn from the neck into the skull here, so the back needs a section between its neighbours, whose shares lie on theirs.
    { place: 1.6, girth: { headCircumference: 0.892 }, ratio: 1.461, square: -0.049, squareAhead: 0, side: 0, front: 0.278 },
    { place: 1.68, girth: { headCircumference: 0.924 }, ratio: 1.484, square: 0.023, squareAhead: 0, side: 0, front: 0.241 },
    { place: 1.85, girth: { headCircumference: 0.965 }, ratio: 1.547, square: 0.17, squareAhead: 0, side: 0, front: 0.122 },
    { place: 2, girth: { headCircumference: 0.945 }, ratio: 1.35, square: 0.129, squareAhead: 0, side: 0, front: 0.083 },
    { place: 2.15, girth: { headCircumference: 0.973 }, ratio: 1.223, square: 0.072, squareAhead: 0.05, side: 0, front: 0.1025 },
  ],
  swellings: {
    // Orbital and supraorbital reliefs in shares of section radius (vertical
    // half-widths in bone-station units, horizontal half-widths in degrees).
    // Holds for adults of both sexes; individual brow prominence and nasal
    // root depth follow each person's measured landmarks in `measureHumanHead`.
    // The root of the nose lies 2.0 mm behind the glabella in women and 2.7 in men (Gordon et al. 1989), hardly a hollow.
    nasion: { place: 2.073, direction: 90, height: 0.015, above: 0.07, below: 0.08, width: 9 },
    browRidge: { place: 2.192, direction: 73.3, height: 0.022, above: 0.12, below: 0.09, width: 18, paired: true },
    browTail: { place: 2.119, direction: 55.5, height: 0.024, above: 0.11, below: 0.08, width: 15, paired: true },
    eyeSocket: { place: 2.058, direction: 62.2, height: -0.075, above: 0.075, below: 0.095, width: 20, paired: true },
    // Under the inner corner of the eye it runs out over the root of the cheek, which is no hollow.
    innerSocket: { place: 2.036, direction: 76.9, height: -0.03, above: 0.07, below: 0.065, width: 11, paired: true },
    lidFold: { place: 2.183, direction: 58.6, height: 0.01, above: 0.07, below: 0.07, width: 12, paired: true },
    // The base on which the nose stands. `drawHumanNose` draws the nose itself.
    noseBridge: { place: 2.002, direction: 90, height: 0.03, above: 0.103, below: 0.113, width: 6.9 },
    // Two low ridges that run apart from the columella to the peaks of the red, with a groove between them that is deepest over the red.
    // Published: 10 to 12 mm apart at the red, 0.9 and 1.2 mm deep in women and men, half a millimetre over the skin outside.
    // ESTIMATE: they stand 7 mm apart under the columella, are 3 to 4 mm broad and have sunk to a third of their height at the red.
    philtralColumn: { place: 1.812, direction: 86.8, height: 0.0055, above: 0.045, below: 0.035, width: 2.1, paired: true },
    philtralTop: { place: 1.835, direction: 87.8, height: 0.003, above: 0.03, below: 0.03, width: 1.8, paired: true },
    philtralDimple: { place: 1.803, direction: 90, height: -0.0155, above: 0.05, below: 0.033, width: 2.2 },
    // Vermilion red is sculpted as a separate part by `drawHumanLips` and sunk behind it by `drawHumanHead`;
    // keeping a base-tube vermilion mound between `labraleInferius` and `labraleSuperius` causes TPS overhang
    // folds across the lower lip border whenever a person's vermilion height is smaller than the reference.
    chin: { place: 1.467, direction: 90, height: 0.062, above: 0.104, below: 0.11, width: 8.5 },
    // The cheek and the border of the jaw have no swelling. `measureHumanHead` holds their places by published depths and breadths.
    temple: { place: 2.191, direction: 24.6, height: -0.022, above: 0.126, below: 0.084, width: 26.8, paired: true },
    nuchalHollow: { place: 1.412, direction: 267.3, height: -0.06, above: 0.242, below: 0.218, width: 24.1 },
    trapezius: { place: 1.012, direction: 304.7, height: 0.05, above: 0.224, below: 0.357, width: 29.8, paired: true },
    mastoid: { place: 1.649, direction: 332.5, height: 0.149, above: 0.145, below: 0.341, width: 13.6, paired: true },
    retromandibularHollow: { place: 1.612, direction: 340.1, height: -0.06, above: 0.24, below: 0.24, width: 28.0, paired: true },
    submentalHollow: { place: 1.158, direction: 90, height: -0.15, above: 0.18, below: 0.15, width: 34.0 },
    sternomastoid: { place: 0.815, direction: 22.4, height: 0.02, above: 0.294, below: 0.45, width: 20.9, paired: true },
    scm: { place: 0.233, direction: 335.8, height: 0.04, above: 0.261, below: 0.309, width: 21.8, paired: true },
  },
  reach: { from: -0.12, root: -0.12, to: 3, depth: 0, round: [{ from: 2.306, to: 3, power: 2 }] },
};
