import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmPrior,
} from "@automovie/interface";

import { HUMAN_HAND_POSTURE_FINGERS } from "../../hand/hand-posture/HUMAN_HAND_POSTURE_FINGERS";
import { HUMAN_HAND_POSTURE_THUMB } from "../../hand/hand-posture/HUMAN_HAND_POSTURE_THUMB";

// Rig convention in the half-body frame (+X forward, +Y up, +Z outward).
// Bisect plumb and lateral to maximize the smaller of the downward and
// outward projections. This opens the axilla while keeping the elbow low.
// Bisect that axis and forward for equal extension and flexion components,
// giving the straightening solve a regular forward bend plane. The skin
// clearance solve derives clinical neutral separately for each person.
const UPPER: AutoMovieVector3Tuple = [0, -Math.SQRT1_2, Math.SQRT1_2];
const LOWER: AutoMovieVector3Tuple = [Math.SQRT1_2, -0.5, 0.5];

/** The law's constants. */
export const HUMAN_ARM_PRIOR_PRIOR: IAutoMovieHumanArmPrior.IPrior = {
  arm: {
    upper: UPPER,
    lower: LOWER,
  },
  hand: {
    // Buryanov and Kotiuk 2010 (Int. J. Morphol. 28(3), X-rays of 66 adults).
    // `joints`, the PIP and DIP from the web over the web-to-tip length, are
    // Table III's. `external`, each finger's web-to-tip length over the middle
    // finger's, and `thumbProximal`, the proximal phalanx over the thumb's two
    // phalanges and tip, follow from Table I's lengths.
    joints: [
      [0.4123, 0.722],
      [0.4057, 0.7368],
      [0.3814, 0.7175],
      [0.3409, 0.6608],
    ],
    external: [0.872, 1, 0.927, 0.716],
    thumbProximal: 0.536,
    posture: HUMAN_HAND_POSTURE_FINGERS,
    thumb: HUMAN_HAND_POSTURE_THUMB,
    // A straight wrist extends the forearm. The radial axis is anterior
    // projected perpendicular to it. Radial × distal faces the other palm.
    along: LOWER,
    across: [Math.SQRT1_2, 0.5, -0.5],
    through: [0, -Math.SQRT1_2, -Math.SQRT1_2],
  },
  // Hand length on stature is ANSUR II's regression, palm length its means'
  // ratio of palm to hand length (Gordon et al. 2014, NATICK/TR-15/007); the
  // thumb over hand length is Greiner 1991's (NATICK/TR-92/011).
  expected: [
    { length: [16.2, 0.1012], palm: 108.7 / 181.1, thumb: 0.351 },
    { length: [21.7, 0.0977], palm: 116.5 / 193.3, thumb: 0.359 },
  ],
};
