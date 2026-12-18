import { HUMAN_FOOT_PRIOR_CASCADE_FOOT } from "../../../internal/foot/foot-prior/HUMAN_FOOT_PRIOR_CASCADE_FOOT";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../../../internal/foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";

/**
 * Named constants of the foot construction that are not one piece's own, in
 * normalised foot coordinates shared by every person: the frame's, the toes'
 * and the malleoli's.
 *
 * Coordinates: `a` along the foot axis from the rearmost point of the heel, in
 * foot lengths; `u` across it from the forefoot's medial extreme (0) to its
 * lateral extreme (1), in foot breadths; heights over the floor either in foot
 * lengths or in lateral malleolus heights. Each constant names its basis:
 *
 * - Published: ANSUR II (Gordon 2014) ratios and lines and Maestro's metatarsal
 *   cascade (reference means of the reliability study, J Foot Ankle Res 2018).
 * - Every other place and proportion: the mean of MakeHuman's average woman and
 *   man, read from their joints and by plane cuts of their left feet
 *   (`src/executable/convertHumanBodyShape.ts`).
 */
export namespace AutoMovieHumanFootPrior {
  /** Foot length Maestro's millimetres are read at, mm (adult mean of ANSUR II women and men). */
  export const CASCADE_FOOT = HUMAN_FOOT_PRIOR_CASCADE_FOOT;

  /** The constants. */
  export const PRIOR = HUMAN_FOOT_PRIOR_PRIOR;
}
