import { HUMAN_FOOT_PRIOR_CASCADE_FOOT } from "../../../internal/foot/foot-prior/HUMAN_FOOT_PRIOR_CASCADE_FOOT";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../../../internal/foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";

/**
 * Named constants of the foot construction that are not one piece's own, in
 * normalised foot coordinates shared by every person: the frame's, the toes'
 * and the malleoli's. A guide's knots and the heel's corner live in the files
 * of the pieces that own them (`AutoMovieHumanFootGuide`,
 * `AutoMovieHumanFootHeelCorner`).
 *
 * Coordinates: `a` along the foot axis from the rearmost point of the heel, in
 * foot lengths; `u` across it from the forefoot's medial extreme (0) to its
 * lateral extreme (1), in foot breadths; heights over the floor either in foot
 * lengths or in lateral malleolus heights. Each constant names its basis:
 *
 * - Published: ANSUR II (Gordon 2014) ratios and lines, Maestro's metatarsal
 *   cascade (reference means of the reliability study, J Foot Ankle Res 2018),
 *   ISO 8559-1 and IBV measurement definitions, Gray 1918 for the form.
 * - Reference median, awaiting a published value: the median over the four
 *   reference bodies f1, f2, m1 and m2, read by exact plane cuts of their left
 *   feet, each also read with one person left out (`docs/anatomy/foot.md`).
 * - Convention: a choice with no measurement yet, stated as such.
 */
export namespace AutoMovieHumanFootPrior {
  /** Foot length Maestro's millimetres are read at, mm (adult mean of ANSUR II women and men). */
  export const CASCADE_FOOT = HUMAN_FOOT_PRIOR_CASCADE_FOOT;

  /** The constants. */
  export const PRIOR = HUMAN_FOOT_PRIOR_PRIOR;
}
