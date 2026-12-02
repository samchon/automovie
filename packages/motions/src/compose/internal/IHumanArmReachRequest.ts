import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A hand attitude a law asks up to a freedom it declares, read as the
 * equivalent the arm can take at its place, or refused.
 *
 * A law rarely needs one exact hand attitude: a card laid face up rests alike
 * at any heading about the vertical, a utensil's point aims along one axis
 * whatever its roll about it. That is the partial orientation constraint of
 * Tolani, Goswami and Badler 2000 (Graphical Models 62:353, section 3.3): the
 * goal leaves a turn psi of the attitude about one axis free, and the arm keeps
 * its swivel phi, so the arm has two free coordinates. Their section 3.3,
 * "Joint limits" (pp. 374-376), finds no usable parameterisation of the region
 * of (phi, psi) the joints' ranges admit and chooses the pair that minimises F
 * = sum over every joint angle but the elbow's hinge of (theta_i - theta_i*)^2,
 * theta_i* the middle of joint i's range, which keeps every joint as near the
 * middle of its range as it can be. Here theta_1 to theta_3 are the shoulder's
 * three angles and theta_5 to theta_7 the wrist's, read as one spherical joint
 * relative to the hinge-only forearm (`readHumanLimbFreeAngles`): the hand's flexion
 * and abduction and the distal twist, which the rig takes in the forearm, so
 * the twist's range is the forearm's. The shoulder's and the wrist's angles
 * each have two families of solutions, the two Euler charts of one rotation
 * (`AutoMovieEngineMotionKinematics.prepareHingedChainAt`'s `free` and its `charts`), so, as
 * the paper does, four problems are solved, one for each combination, and the
 * least F among those meeting the limits is taken. The flow is the paper's own
 * (Tables 2 and 3, p. 379): a
 * reachable goal with partial orientation and the limits on is solved by F's
 * unconstrained minimum over the two variables ("only involves two variables
 * with no constraints", section 3.3), taken where it meets the limits; since
 * that minimum is found "at the expense of possibly violating the joint
 * limits", a goal whose minimum does not is solved as Table 3's, F subject to
 * every angle within its range, a two-variable problem with nonlinear
 * inequality constraints. Both are solved by the trajopt sequential convex
 * optimiser (`HumanSequentialConvex`, a port of `sco::BasicTrustRegionSQP`,
 * Schulman et al. 2014), in radians so that sco's parameters apply in its own
 * units. The search starts at the swivel the arm's fit of the asked attitude
 * chooses from the law's elbow hint (sections 3.2.2 and 3.2.4: the feasible
 * swivel nearest the desired one) and at no turn, and keeps that fit's bend
 * branch. The angles at the solution are checked against the rig's own ranges
 * (`clampJointToSkeleton`, which also reads coupled limits) within the range
 * tolerance (`AutoMovieEngineRomTolerance`): met, the attitude turned by psi is taken;
 * otherwise the attitude is refused naming the joint, its axis and how far past
 * its range it goes, never clamped in silence. The choice is made once where
 * the law plans, never per read.
 */

/*
 * What an attitude's choice is prepared of.
 */
export interface IHumanArmReachRequestFixed {
  /*
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The arm.
   */
  side: AutoMovieHumanSide;

  /*
   * What the refusal names as the action's axis.
   */
  name: string;
}

/*
 * What a law asks of the hand: its attitude, the axis it leaves the turn
 * about free, and where the wrist goes for a candidate attitude.
 */
export interface IHumanArmReachRequest {
  /*
   * The posture the arm is fitted on; its own goal for the arm is replaced.
   */
  posture: IAutoMovieMotionHumanPosture;

  /*
   * The elbow's hint, world metres.
   */
  bend: IAutoMovieVector3;

  /*
   * The attitude the law asks, world.
   */
  requested: IAutoMovieQuaternion;

  /*
   * The world axis the law leaves the turn about free, unit or not.
   */
  axis: IAutoMovieVector3;

  /*
   * The wrist's place for a candidate attitude, world metres (a held prop's
   * offset turns with the hand).
   */
  wrist: (rotation: IAutoMovieQuaternion) => IAutoMovieVector3;
}
