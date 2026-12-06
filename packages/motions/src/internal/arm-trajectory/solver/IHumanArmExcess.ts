/**
 * The largest upper bound a configuration reading establishes on its pairs'
 * excess, by the arm's segment that carries the pair's moving side, the margin
 * conservative advancement certifies nearby states from
 * (`prepareHumanArmMotionDisplacement`). A pair reader (`HumanArmTrajectoryPairs.prepareDeepest`,
 * `HumanArmTrajectoryOverlap.prepareCrossing` and `.prepareEmbedded`) notes every bound it
 * settles a probe or a corner by, read or left unread: a screen's gap between
 * bounding spheres (less, for a segment's sphere about its probes, how far its
 * shapes reach past it), a link pair's certificate, a bounding sphere's or a
 * hull box's bound, or an exact reading; every allowance is no more than zero,
 * so a gap bounds the excess by its negative. A probe a branch-and-bound step
 * skips is no deeper than a reading already noted. An exact reading of a probe
 * or a corner inside its shape notes no bound (positive infinity): a
 * penetration depth is read by iteration, and no state is certified from it.
 *
 * The bounds noted, millimetres, by bucket
 * (`readHumanArmExcessBucket`, `HUMAN_ARM_EXCESS_CROSSING`); negative
 * infinity where none is noted.
 */
export interface IHumanArmExcess {
  /**
   * The largest bound noted in each bucket.
   */
  values: number[];
}
