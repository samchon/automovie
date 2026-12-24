import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieHingedChainGeometry } from "./IAutoMovieHingedChainGeometry";
import type { IAutoMovieSwivelNear } from "./IAutoMovieSwivelNear";

/**
 * Inputs of two-bone arm IK whose mid joint bends only about its own hinge,
 * with the root's free swivel chosen by the caller's range-of-motion score.
 *
 * @todo Waits for the engine to solve a chain of any length between two ends to
 *   a required accuracy. Then that request and its remaining error replace this
 *   type.
 */
export namespace IAutoMovieHingedArmArticulation {
  /**
   * The chain geometry, the target and the score that picks the swivel.
   *
   * The elbow rotates about `hinge` alone, so its abduction and twist stay
   * zero. The root-to-effector span is |m(θ)|² = k + α cos θ + β sin θ.
   * Solving it for the target distance gives two bend branches. An unreachable
   * target takes the fully extended or folded root. A root outside `range`
   * stops at the nearer limit, and the result reports the `shortfall`.
   *
   * The root first aims the chain at the target. Any extra rotation about that
   * line, the swivel, keeps the effector in place. The solver sweeps the swivel
   * in 1-degree steps on each branch. It orders candidates by least
   * `overshoot`, zero strictly first, positive ties within 1e-9. It then orders
   * by least `deviation`. Golden-section search refines each local minimum
   * between its neighbouring steps. So the pose follows a moving target
   * continuously, and mirrored requests give mirrored swivels.
   *
   * `excluded` spares scoring of certified refusals without changing the
   * result. `near` continues a nearby fit without a sweep. Every result names
   * its branch and swivel for such a continuation.
   *
   * Returns `null` for a degenerate chain. That is a mid or end offset
   * or a hinge without length, a target on the root, or a hinge parallel to the
   * far segment. `AutoMovieCoreKinematics.armChainFault` reports such a rig.
   */
  export interface IProps extends IAutoMovieHingedChainGeometry {
    /**
     * Score a candidate's bone-local root and mid rotations.
     *
     * The caller owns the decomposition convention and the rig's constraints.
     * Scoring runs synchronously over many candidates. It must be
     * deterministic, return finite scores and leave the rotations unchanged.
     * An exception aborts the solve. The callback is not kept after return.
     */
    score: (upper: IAutoMovieQuaternion, lower: IAutoMovieQuaternion) => IScore;

    /**
     * Given the root rotation at a swivel on one branch, a test whether every
     * swivel from `low` to `high` degrees certainly scores a positive
     * `overshoot`. Omitted, every step is scored.
     *
     * Return only certainties, such as
     * `AutoMovieGeometryChainFitOperations.prepareBoxExcludedSwivels`; the result then equals
     * the full sweep's. Both functions run synchronously and are not kept.
     * Never mutate the rotations `upper` returns.
     */
    excluded?: (
      upper: (swivel: number) => IAutoMovieQuaternion,
    ) => (low: number, high: number) => boolean;

    /**
     * The seed of a nearby target's fit to continue. Its swivel is refined
     * within one step either way to its tolerance, with no sweep. Its branch
     * falls back to the last one when fewer exist. Omitted, every swivel is
     * swept.
     */
    near?: IAutoMovieSwivelNear;

    /**
     * Largest difference, in `deviation`'s unit, at which two deviations count
     * as equal and `tiebreak` decides. Omitted, deviations compare exactly and
     * `tiebreak` is not read.
     */
    tie?: number;
  }

  /**
   * One candidate's score, compared by `overshoot`, then `deviation`, then
   * `tiebreak`.
   *
   * The second key follows task priority (Siciliano and Slotine 1991): it
   * decides only among the first objective's optima.
   */
  export interface IScore {
    /**
     * Nonnegative total range-of-motion excess in degrees. Zero is strictly
     * preferred over every positive value.
     *
     * @minimum 0
     */
    overshoot: number;

    /**
     * Finite effort in caller-defined units, or a lower bound of it when
     * `exact` is given.
     */
    deviation: number;

    /**
     * Exact effort, no smaller than `deviation`. Called at most once per
     * candidate, only when the bound cannot decide a comparison. Use it for a
     * costly nonnegative term.
     */
    exact?: () => number;

    /**
     * Secondary objective in caller-defined units, read when `tie` is given;
     * omitted means zero. Called at most once per candidate.
     */
    tiebreak?: () => number;
  }
}
