import type {
  IAutoMovieAngleRange,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A certified lower bound, over an interval of swivels, of the hand turn's
 * unmade excess: how far the forearm's twist and the wrist's flexion and
 * abduction the hand's turn asks lie past their reserved ranges, the sum the
 * strain adds to `UNMADE` for a place whose turn the forearm and the wrist
 * cannot make (`motionHumanBendStrain`). Where it is positive over a
 * whole arc every place there is unmade, so its strain is at least `UNMADE`
 * plus it.
 *
 * Derivation. A candidate's lower-arm world rotation is `W(ψ) = P · U(ψ) · L ·
 * M`, with the shoulder's parent frame `P`, the upper arm's bone-local rotation
 * `U(ψ)` at swivel `ψ`, the lower arm's rest `L` and the branch's one hinge
 * rotation `M`. `U(ψ)` is a fixed rotation turned about a fixed axis by `ψ`
 * (the swivel parameterisation of Tolani, Goswami and Badler 2000), so the
 * quaternion of the turn the hand asks, `q(ψ) = W(ψ)⁻¹ · R`, is linear in
 * `cos(ψ/2)` and `sin(ψ/2)`, and every entry of its rotation matrix is linear
 * in `cos ψ` and `sin ψ`; each is fitted exactly from three swivels and checked
 * at two more.
 *
 * - The forearm's twist. The strain splits `q` into a swing and a twist about the
 *   forearm's axis `t` (Dobrowolski's swing-twist, `swingTwist`) and reads the
 *   twist's signed angle, `wrap(2 atan2(q_v · t̂, q_w))` for a unit axis. The
 *   vector `(q_w, q_v · t̂)` of two half-angle sinusoids is enclosed by
 *   `humanBendEnclosureOuter` on the half swivels; where it may
 *   come within `FLOOR` of the origin the twist is undefined (the swing's half
 *   turn) and nothing is certified.
 * - The wrist. The swing `S` turns `t` to `d = q t` about an axis perpendicular
 *   to `t`, so `Sᵀ t = 2 (t · d) t − d`. On a hand whose basis composes its
 *   twist proximally, `Rz(τ) Ry(a) Rx(f)`, with its twist axis along `t` (`σ`
 *   the sign the handedness and the axes' sense give), the decomposition reads
 *   flexion `atan2(m21, m22)` and abduction `atan2(−m20, cos)` from the entries
 *   `m2j = σ (Sᵀ t) · e_j`, which are `−σ d · e_abd`, `t · d` and `−σ d ·
 *   e_flex`: flexion is `atan2(−σ d · e_abd, t · d)` and abduction `asin(σ d ·
 *   e_flex)`, each of sinusoids of the full swivel, enclosed by `outer` and
 *   `middle`.
 * - Each reading may be either chart (`alternateRigJointAngles`: the outer angle
 *   a half turn on, the middle one reflected about its right angle) and any
 *   full-turn alias after the rest frame's lift, so each excess is the least
 *   over both charts' intervals and every shift
 *   (`humanBendEnclosureExcess`), the excess being convex in
 *   the angle.
 *
 * A hand whose basis is not of that form, or a branch whose rotation fails the
 * premise, bounds the wrist's share by 0 and the twist's alone stands; an arc
 * where the twist itself is not certified is bounded by 0.
 */

/** Inputs for bounding the unmade hand turn over a swivel interval. */
export interface IHumanBendUnmadeBoundProps {
  /**
   * The shoulder's parent world rotation, the chain's upper world rotation.
   */
  parent: IAutoMovieQuaternion;

  /**
   * The lower arm's rest rotation in the upper arm's frame.
   */
  rest: IAutoMovieQuaternion;

  /**
   * The hand's world rotation the goal asks.
   */
  rotation: IAutoMovieQuaternion;

  /**
   * The forearm's twist axis, as the strain reads it.
   */
  axis: IAutoMovieVector3;

  /**
   * The forearm's twist range, degrees; absent, the twist has no excess.
   */
  range: IAutoMovieAngleRange | null | undefined;

  /**
   * The hand's clinical axes, as the strain decomposes the swing on them;
   * absent, the wrist has no excess.
   */
  handAxes: IAutoMovieJointAxes | undefined;

  /**
   * The hand's rest frame.
   */
  handFrame: IAutoMovieRestFrame | undefined;

  /**
   * The hand's range; null, the wrist has no excess.
   */
  handRange: IAutoMovieJointConstraint | null;
}
