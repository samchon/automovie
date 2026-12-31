/**
 * Bones inside the head and the middle of the left eye. Heights count from the eyes: above
 * them as shares of the way to the vertex, below them of that to the menton. Ways ahead count
 * from the glabella as shares of the length of the head, which is measured from there. How deep
 * the eye lies is a measure of its own and does not move the skull. The eye is a share of the
 * length left of the midline. The landmarks of the skin are places and directions of
 * `HUMAN_HEAD_FORM`, those of the pairs on the left.
 *
 * ESTIMATE: read on one woman.
 */
export const HUMAN_HEAD_SITES = {
  neck: { up: -1.378, ahead: -0.725 },
  neckMiddle: { up: -0.9845, ahead: -0.6614 },
  sella: { up: -0.1355, ahead: -0.4814 },
  crown: { up: 0.945, ahead: -0.6892 },
  eye: { left: 0.1642, up: 0, ahead: -0.1442 },
  // The 45-degree contact between menton and pogonion.
  chin: 1.38,
  landmarks: {
    // The highest, the hindmost and the widest point of the vault's ellipsoid.
    vertex: { place: 2.945, direction: 90 },
    opisthocranion: { place: 2.58, direction: 270 },
    eurion: { place: 2.306, direction: 0 },
    glabella: { place: 2.1808, direction: 90 },
    frontotemporale: { place: 2.24, direction: 53 },
    // The outer end of the brow over the edge of the orbit.
    zygofrontale: { place: 2.135, direction: 51 },
    // The outer edge of the orbit beside the eye.
    orbitSide: { place: 2.072, direction: 54 },
    // The brow over the pupil, where its hair lies, and over that as high as the glabella.
    supraorbitale: { place: 2.148, direction: 70 },
    superciliare: { place: 2.18, direction: 70.5 },
    // The inner end of the brow, as high. Read from higher up, the skin is pulled down there and the roof of the orbit has less room.
    browHead: { place: 2.148, direction: 78 },
    zygion: { place: 1.965, direction: 25 },
    // From the sellion to the glabella the nasion lies two fifths of the way.
    nasion: { place: 2.1228, direction: 90 },
    sellion: { place: 2.0842, direction: 90 },
    // Beside it, where the wall of the nose meets the inner edge of the orbit.
    noseRoot: { place: 2.07, direction: 84 },
    // Where that wall meets the cheek at the lower end of the bone, halfway down to the tip, and halfway between both.
    noseSide: { place: 1.998, direction: 81 },
    noseWall: { place: 2.034, direction: 82.6 },
    subnasale: { place: 1.86, direction: 90 },
    labraleSuperius: { place: 1.775, direction: 90 },
    stomion: { place: 1.735, direction: 90 },
    labraleInferius: { place: 1.685, direction: 90 },
    sublabiale: { place: 1.615, direction: 90 },
    pogonion: { place: 1.49, direction: 90 },
    menton: { place: 1.29, direction: 90 },
    cervical: { place: 1, direction: 90 },
    // The face beside the midline: under the pupil on the edge of the orbit and on the cheek, on the cheekbone, beside the wing
    // of the nose and at the corner of the mouth. Those round the wing and the lip lie within a centimetre of each other, so each is the
    // place of the form that the mean woman and the mean man have there. Two that had to pass each other would crease the skin between.
    orbitale: { place: 2, direction: 69 },
    subpupil: { place: 1.958, direction: 70 },
    cheekbone: { place: 1.945, direction: 61.5 },
    // Halfway round from there to the zygion.
    malar: { place: 1.955, direction: 43 },
    alarBase: { place: 1.919, direction: 78.5 },
    mouthSide: { place: 1.727, direction: 73.5 },
    // The cheek beside the upper lip, over the hind teeth, over the ramus, beside the lower lip and beside the chin.
    lipSide: { place: 1.814, direction: 71.5 },
    lipFront: { place: 1.83, direction: 82.6 },
    // Beside the base of the wing as high as that, halfway aside to the cheek under the pupil.
    alarSide: { place: 1.919, direction: 75.8 },
    // On the way from the base of the wing to the hind teeth.
    cheekFront: { place: 1.872, direction: 73 },
    buccal: { place: 1.745, direction: 57 },
    masseter: { place: 1.655, direction: 42 },
    jowl: { place: 1.61, direction: 66 },
    chinSide: { place: 1.617, direction: 71.2 },
    // In the fold over the chin, halfway to there.
    chinFold: { place: 1.616, direction: 81.5 },
    // The border of the jaw from the chin back to its angle.
    jawFront: { place: 1.34, direction: 70.5 },
    jawMiddle: { place: 1.375, direction: 52.5 },
    jawBack: { place: 1.4, direction: 30 },
    jawSide: { place: 1.41, direction: 16.5 },
    gonion: { place: 1.42, direction: 3 },
    mastoid: { place: 1.8018, direction: 337.04 },
    nape: { place: 1.52, direction: 270 },
  },
} as const;
