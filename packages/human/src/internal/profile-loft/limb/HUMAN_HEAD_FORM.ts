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
    { place: 2, girth: { headCircumference: 0.96 }, ratio: 1.35, square: 0.129, squareAhead: 0, side: 0, front: 0.092 },
    { place: 2.15, girth: { headCircumference: 0.968 }, ratio: 1.275, square: 0.072, squareAhead: 0.014, side: 0, front: 0.1025 },
  ],
  swellings: {
    // Orbital and supraorbital reliefs in shares of section radius (vertical
    // half-widths in bone-station units, horizontal half-widths in degrees).
    // Source: PMC12459598 (male supraorbital torus projects ~1.6 mm further
    // forward than female with a deeper upper orbital recess); ESTIMATE: sex
    // multipliers scale the base relief across adults while individual brow
    // height and nasal root depth follow `measureHumanHead`.
    // A relief of height H and half-width w has a crest with the radius w^2 / 2H. ESTIMATE: skin over the brow and in the orbit bends by
    // no less than 10 mm, so w is at least the root of 2 |H| 10 mm: 0.43 stations times the root of the share, by 84 mm of radius
    // and 95 mm from one station to the next. The socket is no deeper than that rule leaves it under the rim, whose lower margin lies
    // 17.5 mm over the pupil in women and 15.8 in men (Ju et al. 2024, PMC11588936). Deeper, it is so wide that it takes the brow away.
    // The root of the nose lies 2.0 mm behind the glabella in women and 2.7 in men (Gordon et al. 1989), hardly a hollow.
    nasion: { place: 2.073, direction: 90, height: 0.015, above: 0.06, below: 0.075, width: 8.5 },
    // The source prints the difference between the sexes only, 1.6 mm on 84. The mean of both is the relief fitted to the skin.
    browRidge: { place: 2.192, direction: 73.3, height: 0.014, above: 0.14, below: 0.095, width: 16, paired: true, sex: { female: 0.55, male: 1.2 } },
    browTail: { place: 2.119, direction: 55.5, height: 0.003, above: 0.13, below: 0.11, width: 17, paired: true, sex: { female: 0.6, male: 1.4 } },
    eyeSocket: { place: 2.058, direction: 66, height: -0.034, above: 0.085, below: 0.095, width: 14, paired: true, sex: { female: 0.85, male: 1.0 } },
    // The wall of the nose falls back to the edge of the orbit at the inner end of the socket, to the depth that `measureHumanHead` holds.
    // ESTIMATE: moderate medial orbital recess kept strictly inside the orbit so it does not pull a supraorbital frown hollow above the medial eye.
    innerSocket: { place: 2.045, direction: 83, height: -0.028, above: 0.075, below: 0.08, width: 10, paired: true },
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
    // ESTIMATE: stronger male mental prominence (`sex: { female: 0.92, male: 1.15 }`); lateral chin width and
    // paired tubercles follow `CHIN` in `measureHumanHead` (Lin et al. 2026, PMC13840080).
    chin: { place: 1.467, direction: 90, height: 0.062, above: 0.104, below: 0.11, width: 8.5, sex: { female: 0.92, male: 1.15 } },
    // The cheek and the border of the jaw have no swelling. `measureHumanHead` holds their places by published depths and breadths.
    // The hollow of the temple lies between the line over the brow and the arch of the cheekbone, staying clear of the 0-degree ear-to-vertex meridian.
    temple: { place: 2.18, direction: 26, height: -0.018, above: 0.17, below: 0.09, width: 24, paired: true },
    // Under the skull and the border of the jaw the skin is that of the person's neck, so the form states no muscle and no hollow there.
    mastoid: { place: 1.649, direction: 332.5, height: 0.149, above: 0.145, below: 0.341, width: 13.6, paired: true },
    retromandibularHollow: { place: 1.612, direction: 340.1, height: -0.06, above: 0.24, below: 0.24, width: 28.0, paired: true },
    submentalHollow: { place: 1.158, direction: 90, height: -0.15, above: 0.18, below: 0.15, width: 34.0 },
  },
  reach: { from: -0.12, root: -0.12, to: 3, depth: 0, round: [{ from: 2.306, to: 3, power: 2 }] },
};
