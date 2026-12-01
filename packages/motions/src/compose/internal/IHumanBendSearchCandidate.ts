import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanBendSearchAngles } from "./IHumanBendSearchAngles";

/*
 * One elbow place of a hand goal as the search reads it.
 */
export interface IHumanBendSearchCandidate {
  /*
   * The elbow's place, world metres.
   */
  elbow: IAutoMovieVector3;

  /*
   * The shoulder's clinical angles, degrees.
   */
  angles: IHumanBendSearchAngles;

  /*
   * The forearm's world rotation the clearance was read at: the hinge's,
   * with the twist share of the hand's rotation the engine's fit gives a
   * distally twisting forearm (`motionHumanBendSweep`); solved when first
   * read where the clearance did not need it.
   */
  forearm: IAutoMovieQuaternion;

  /*
   * Degrees out of range plus the upper arm's and the forearm's depth in the
   * trunk and the legs past what the arm's trajectory admits, as degrees of turn
   * at the shoulder (`motionHumanBendSweep`); 0 when allowed. Read on
   * demand: the clearance is posed only when it is first read.
   */
  overshoot: number;

  /*
   * The joints' share of `overshoot`, a certified lower bound of it known
   * without posing the arm, which a ranking passes on (`IScore.floor`).
   */
  floor: number;

  /*
   * Whether `overshoot` is above 0, learnt from the joints or the
   * clearance's first excess without reading the whole, which a ranking
   * passes on (`IScore.positive`).
   */
  positive: () => boolean;

  /*
   * The strain, unitless; read on demand where `least` is given.
   */
  strain: number;

  /*
   * A certified lower bound of `strain` known without reading it, where the
   * hand's share of the strain is deferred
   * (`humanBendStrainLeast`); absent where `strain` is
   * cheap.
   */
  least?: number;
}
