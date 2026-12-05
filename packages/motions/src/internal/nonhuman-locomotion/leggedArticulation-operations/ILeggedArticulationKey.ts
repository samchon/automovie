import type { IAutoMovieQuaternion } from "@automovie/interface";

/*
 * A leg's articulation between its key times, and the closed form that lands
 * its foot exactly at a sample.
 *
 * The keys sit at the leg's phase nodes, as in towr's phase-based nodes
 * (towr d6c6787, towr/src/nodes_variables_phase_based.cc, BSD-3-Clause): every
 * touchdown and lift-off, and the apex that splits each swing, where
 * Cheetah-Software's FootSwingTrajectory also splits its swing (c71c5a1,
 * common/src/Controllers/FootSwingTrajectory.cpp, MIT). From key to key each
 * link turns by a cubic Hermite polynomial in the tangent space of the
 * segment's first key, with towr's coefficients (towr/src/polynomial.cc,
 * CubicHermitePolynomial::UpdateCoeff). A key's angular velocity is its
 * stance's chord rate at a touchdown or lift-off, so a stance turns at one
 * rate between its keys and the swing leaves and meets it smoothly; at an apex
 * it is the three-point rate of both chords (C. de Boor, "A Practical Guide to
 * Splines", 1978, ch. IV). The end rate is mapped into the segment's tangent
 * space by the inverse right Jacobian, so the turn is continuous in rate.
 *
 * At a sample the guided links fix the bent link's world attitude, and so the
 * point where its origin must lie for the tip's joint to land on its goal. The
 * two links before it reach that point by the two-link closed form, as
 * ozz-animation's IKTwoBoneJob does (744eb9d,
 * src/animation/runtime/ik_two_bone_job.cc, MIT), bent to the side its middle
 * joint takes at rest, held in the frame that carries the pair, as ozz's
 * pole_vector holds the bend plane; the bent link keeps its guided world attitude and the tip takes the
 * sole's. Out of the pair's span, the bent link turns about the foot's joint
 * just far enough to bring its origin into the span; a foot beyond the whole
 * chain's reach from the guided links keeps the guides and falls short.
 */
/** One key: its time and every link's articulation there. */
export interface ILeggedArticulationKey {
  time: number;
  rotations: readonly IAutoMovieQuaternion[];
  /**
   * Which side's chord sets the key's angular velocity: the segment before
   * it (a lift-off, ending a stance), after it (a touchdown, starting one) or
   * both, weighted by the three-point rule.
   */
  rate: "before" | "after" | "both";
}
