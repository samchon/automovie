import type {
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import type { IHumanBendSearchAngles } from "./IHumanBendSearchAngles";
import type { IHumanBendUnmadeBoundProps } from "./IHumanBendUnmadeBoundProps";

/*
 * A certified lower bound of the elbow search's strain over an interval of
 * swivels, for the engine's branch and bound (`hingedSwivelBounded`, Land and
 * Doig 1960): a step whose bracket's bound already exceeds a legal place's
 * exact strain is never scored, and the search keeps the full sweep's choice.
 *
 * The strain of a place is at least the shoulder's share `S = Σ ((θ_i − n_i) /
 * h_i)^2` over flexion, abduction and twist, the clinical angles `θ_i` the
 * decomposition reads against the hanging arm's `n_i` over each axis's half
 * range `h_i`; with a hand rotation it is `S` plus non-negative shares, or
 * `UNMADE` plus a positive excess, so at least `min(S, UNMADE)`
 * (`humanBendStrainLeast`). This bounds `S` over an arc from
 * its swivel readings.
 *
 * Derivation. The upper arm's bone-local rotation at a swivel `ψ` is a fixed
 * rotation turned about the fixed shoulder-to-wrist axis by `ψ`, so every entry
 * of its matrix on the clinical basis is `a + b cos ψ + c sin ψ` (Rodrigues'
 * formula; Tolani, Goswami and Badler 2000, the swivel parameterisation, with
 * the joint angles sinusoids of the swivel as in Shimizu et al. 2008), fitted
 * exactly from three swivels (`AutoMovieEngineSwivelJointReadings`). The decomposition reads
 * the middle angle as `atan2(s, cos)`, `asin(s)` on a rotation, of one such
 * entry `s`, and each outer angle as `atan2(y, x)` of two entries, times the
 * basis's handedness for the twist. Each is enclosed over an arc in closed form
 * (`AutoMovieMotionHumanBendEnclosure`: the sinusoid's exact range under
 * `asin`, and a Lipschitz spread of `atan2`).
 *
 * - The decomposition then reports one of two charts, the principal or the
 *   alternate (`alternateRigJointAngles`: each outer angle turned a half turn,
 *   the middle one reflected about its right angle), lifts it through the rest
 *   frame (`sign · rig + neutral`) and may take any full-turn alias nearest the
 *   range (`nearestAngleAlias`). Each axis's reading therefore lies in the
 *   union of two intervals and their full-turn shifts, and its distance from
 *   `n_i` is at least the least distance to that union, taken for each axis
 *   apart, so the bound holds whichever chart the range chooses.
 * - Gimbal lock: the decomposition pins an outer angle where the projected
 *   cosine, the length of either outer vector, falls to about 1.5e-8. An arc
 *   where either outer vector or the middle angle's cosine may fall under
 *   `HUMAN_BEND_ENCLOSURE_FLOOR` is never certified, so the pinned
 *   branch never lies in a certified arc, and there the `asin` slope is at most
 *   `1 / FLOOR`.
 * - Rounding: the fit and the decomposition err by about 1e-15 in an entry, at
 *   most `1e-15 / FLOOR` radians in an angle; every interval is widened by
 *   `HUMAN_BEND_ENCLOSURE_SLACK` degrees, many orders above that,
 *   and the squares and their sum are taken of non-negative distances, which
 *   rounding to nearest keeps monotone.
 *
 * With a hand rotation, where the turn's unmade excess (the forearm's twist and
 * the wrist's flexion and abduction past their reserved ranges) is certified
 * positive over the whole arc (`AutoMovieMotionHumanBendUnmadeBound`), every
 * place there leaves the turn unmade, so the bound is `UNMADE` plus that
 * excess's bound, which ranks the unmade places among themselves; elsewhere it
 * is `min(S, UNMADE)`'s bound.
 *
 * An arc the bound cannot certify (a vector near gimbal, or a joint whose
 * rotation is not the premised sinusoid, which the preparation checks at two
 * more swivels against the decomposition itself) is bounded by 0, the strain's
 * own floor, and the search scores it exactly.
 */

/** Inputs for bounding elbow strain over a swivel interval. */
export interface IHumanBendBoundProps {
  /**
   * The upper arm's clinical basis, admitted and normalized.
   */
  basis: IAutoMovieJointAxes;

  /**
   * The upper arm's rest frame, lifting rest-relative degrees to clinical
   * ones.
   */
  frame: IAutoMovieRestFrame | undefined;

  /**
   * The upper arm's range, whose half widths the strain divides by.
   */
  range: IAutoMovieJointConstraint | null;

  /**
   * The hanging arm's clinical shoulder angles, degrees.
   */
  neutral: IHumanBendSearchAngles;

  /**
   * The hand's turn the strain adds, whose unmade excess bounds an unmade
   * place from below (`AutoMovieMotionHumanBendUnmadeBound`); absent where
   * the goal asks no rotation.
   */
  hand: IHumanBendUnmadeBoundProps | undefined;
}
