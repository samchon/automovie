import type { IAutoMovieHumanHeadPrior } from "@automovie/interface";

/** The population's prior. */
export const HUMAN_HEAD_PRIOR_PRIOR: IAutoMovieHumanHeadPrior.IPrior = {
  ratios: {
    neck: 0.5806,
    forward: 0.8043,
  },
  profile: {
    unit: 118.6,
    glabella: 0.14,
    nasion: 1.9,
    subnasale: 6,
    pogonion: 0,
    lips: { upper: 3, lower: 2 },
    sulcus: 4,
    lip: 1 / 3,
    chin: 1 / 3,
    bridge: 0.875,
  },
  frame: {
    tragion: 0.637,
    tragionDrop: 0.07,
    base: 0.962,
    zygion: 0.1,
    arch: 0.25,
    frontal: 0.16,
    plan: 2.5,
  },
  face: {
    profileKnots: [-0.3, 0, 0.2, 0.55, 1, 1.25],
    profile: [0, 0.82, 0.86, 0.6, 0.2, 0],
    dorsum: [0.7, 0.66, 0.6, 0.52, 0.48, 0.5],
    tipBall: [0.8, 0.46, 0.72],
    ala: [11, 0.62, 0.3, 0.25, 0.2, 0.4],
    underside: [0.05],
    nasolabial: [101.25, 3.75],
    gape: 0.012,
    joint: 0.09,
    philtrum: [0.9, 3.2],
    eyeRecess: 13.5,
    // Place the globe axis at Rana 2023's MRD1:MRD2 (3.5:5.2) split inside
    // the palpebral fissure so the upper lid clears the pupil and the lower
    // lid meets the inferior limbus without scleral show.
    globeRise: 0.45,
    radius: 11.392,
    margin: [
      [-1.6, 1.27, -3.3, -0.14, -0.7, -0.1],
      [0.28, 1, 0.08, 0.01, 0.08, 0.033],
      [1, 0.03, -0.034, -0.02, 0.062, 0.018],
    ],
    marginForward: 6.26,
    nostrilSize: [0.33, 0.15],
    nostrilCentre: [0.42, 0.5],
    nostrilSweep: 40,
  },
  // Frankfort to mandibular plane 25 degrees, steeper in women; gonial angle
  // about 120 in men and 125 in women.
  mandible: {
    plane: [25, 2.5],
    angle: [122.5, 2.5],
  },
};
