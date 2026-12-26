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
  landmarks: {
    // The highest, the hindmost and the widest point of the vault's ellipsoid.
    vertex: { place: 2.945, direction: 90 },
    opisthocranion: { place: 2.58, direction: 270 },
    eurion: { place: 2.306, direction: 0 },
    glabella: { place: 2.1808, direction: 90 },
    frontotemporale: { place: 2.2225, direction: 51.16 },
    zygion: { place: 1.8643, direction: 20.34 },
    nasion: { place: 2.0842, direction: 90 },
    pronasale: { place: 1.8752, direction: 90 },
    subnasale: { place: 1.8044, direction: 90 },
    alare: { place: 1.8410, direction: 78.40 },
    labraleSuperius: { place: 1.7464, direction: 90 },
    stomion: { place: 1.6705, direction: 90 },
    labraleInferius: { place: 1.5945, direction: 90 },
    sublabiale: { place: 1.5381, direction: 90 },
    pogonion: { place: 1.4537, direction: 90 },
    menton: { place: 1.2227, direction: 90 },
    cervical: { place: 1.0589, direction: 90 },
    gonion: { place: 1.36, direction: 347.98 },
    mastoid: { place: 1.8018, direction: 337.04 },
    nape: { place: 1.52, direction: 270 },
  },
} as const;
