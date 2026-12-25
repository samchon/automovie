import type { IHumanFacePlace } from "./IHumanFacePlace";

/**
 * The places of the face that its muscles move (`HUMAN_FACE_MOTIONS`).
 *
 * A place off the median plane has its twin on the other side.
 *
 * Own: the choice of the places. Each lies where a muscle ends in the skin or on the way between
 * two such ends, and `HUMAN_FACE_MOTIONS` needs no other.
 *
 * @reference L. G. Farkas, Anthropometry of the Head and Face, 2nd ed., Raven Press, 1994: the
 *   stations.
 * @reference ISO/IEC 14496-2 (MPEG-4 Visual), facial animation parameters: feature points that
 *   move in units of the person's own face.
 */
export const HUMAN_FACE_PLACES = {
  // The forehead and the brow.
  forehead: { of: { nasion: 1 }, by: [0, 0.62, 0] },
  foreheadSide: { of: { globe: 1 }, by: [0.2, 0.75, 0.05] },
  glabella: { of: { nasion: 1 }, by: [0, 0.18, 0] },
  browInner: { of: { endocanthion: 1 }, by: [0.1, 0.32, 0] },
  browMiddle: { of: { globe: 1 }, by: [0.28, 0.35, 0.05] },
  browOuter: { of: { exocanthion: 1 }, by: [-0.08, 0.3, 0.1] },
  temple: { of: { exocanthion: 1 }, by: [-0.2, 0, 0.18] },

  // Around the eye.
  lidFold: { of: { globe: 1 }, by: [0.25, 0.2, 0.05] },
  underEye: { of: { globe: 1 }, by: [0.15, -0.35, 0.2] },
  infraorbital: { of: { globe: 1 }, by: [0.2, -0.36, -0.08] },

  // The nose.
  noseRoot: { of: { nasion: 0.5, endocanthion: 0.5 } },
  noseSide: { of: { pronasale: 0.35, endocanthion: 0.65 } },
  ala: { of: { subnasale: 1 }, by: [-0.05, 0.12, 0.25] },
  noseBase: { of: { subnasale: 1 } },
  noseTip: { of: { pronasale: 1 } },

  // The cheek.
  cheekTop: { of: { globe: 1 }, by: [-0.05, -0.33, 0.42] },
  cheek: { of: { globe: 1 }, by: [0, -0.7, 0.37] },
  cheekHollow: { of: { cheilion: 1 }, by: [-0.25, 0.08, 0.37] },
  cheekBack: { of: { tragion: 0.5, cheilion: 0.5 } },
  nasolabial: { of: { cheilion: 0.5, subnasale: 0.5 }, by: [-0.025, 0.06, 0.125] },
  cornerFold: { of: { cheilion: 1 }, by: [-0.05, 0.2, 0.22] },

  // The mouth.
  corner: { of: { cheilion: 1 } },
  modiolus: { of: { cheilion: 1 }, by: [-0.06, 0, 0.17] },
  underCorner: { of: { cheilion: 1 }, by: [-0.05, -0.25, 0.05] },
  upperBorder: { of: { stomion: 0.5, subnasale: 0.5 }, lip: 1 },
  upperBorderSide: { of: { stomion: 0.5, subnasale: 0.5 }, by: [-0.05, -0.02, 0.2], lip: 1 },
  upperEdge: { of: { stomion: 1 }, lip: 1 },
  upperEdgeSide: { of: { stomion: 0.45, cheilion: 0.55 }, lip: 1 },
  lowerEdge: { of: { stomion: 1 }, lip: -1 },
  lowerEdgeSide: { of: { stomion: 0.45, cheilion: 0.55 }, lip: -1 },
  lowerBorder: { of: { labraleInferius: 1 }, lip: -1 },
  lowerBorderSide: { of: { labraleInferius: 1 }, by: [-0.05, 0, 0.2], lip: -1 },
  sublabial: { of: { sublabiale: 1 }, lip: -1 },
  chin: { of: { pogonion: 1 } },
  chinSide: { of: { pogonion: 1 }, by: [-0.05, 0.05, 0.16] },
} as const satisfies Readonly<Record<string, IHumanFacePlace>>;
