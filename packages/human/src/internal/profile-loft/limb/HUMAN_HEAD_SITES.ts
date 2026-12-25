/**
 * Bones inside the head as shares of the head's height above and of its length
 * ahead of the eyes, the eye as a share of that length left of the midline, and the landmarks of its skin as places and directions of
 * `HUMAN_HEAD_FORM`. Paired landmarks are the left ones.
 *
 * ESTIMATE: read on one woman.
 */
export const HUMAN_HEAD_SITES = {
  neck: { up: -0.7396, ahead: -0.5808 },
  neckMiddle: { up: -0.5284, ahead: -0.5172 },
  sella: { up: -0.0727, ahead: -0.3372 },
  crown: { up: 0.4736, ahead: -0.5329 },
  eye: 0.1642,
  landmarks: {
    vertex: { place: 2.9411, direction: 90 },
    opisthocranion: { place: 2.361, direction: 270 },
    eurion: { place: 2.3853, direction: 357.14 },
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
    gonion: { place: 1.2622, direction: 347.98 },
    mastoid: { place: 1.8018, direction: 337.04 },
  },
} as const;
