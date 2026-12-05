import type {
  IAutoMovieHumanCanonicalSolids,
  IAutoMoviePhysicalProfile,
} from "@automovie/interface";
import type { IHumanJointStrengthPerson } from "../internal/joint/read-human-joint-strength/IHumanJointStrengthPerson";
import { humanCanonicalProfileBuild } from "../internal/canonical-body/canonical-profile/humanCanonicalProfileBuild";


/**
 * The contact and mass profile of a polygon man, built from the same joints and
 * girth radii its drawing is built from, at the canonical T-pose rest.
 *
 * The trunk, neck, head, limbs, palm, rear foot and toe phalanges use convex
 * hulls of the same ring vertices as the drawing. Where proportions change
 * between rings, the convex faces and the loft's triangles can take different
 * diagonals between those vertices. The foot carries the heel and midfoot
 * modules, and the toes pivot at the ball with their phalanx hulls. The hand
 * uses girth-radius capsules for its phalanges so the grasp solver can compute
 * their contact in closed form.
 *
 * A foot can also carry a simulation-only sole box in `contactShapes`. The box
 * gives a planted foot a contact face across the heel and forefoot support
 * points. It has no mass. The motion audits read the skin hulls.
 *
 * Masses are Dempster's shares of body mass as tabulated by Winter
 * (Biomechanics and Motor Control of Human Movement, 4th ed., table 4.1): hand
 * 0.006, forearm 0.016, upper arm 0.028, thigh 0.100, leg 0.0465, foot 0.0145,
 * thorax 0.216, abdomen 0.139, pelvis 0.142 and head with neck 0.081, the head
 * taking de Leva's (1996) 0.0694 and the neck the rest; the hand's share is
 * split over the palm and the phalanges by collider volume, a uniform density
 * within the hand, and the foot's over the rear foot and the toes the same way.
 * Each segment's centre of mass and inertia are those of its colliders as
 * uniform solids, combined by the parallel-axis theorem, the way physics
 * engines derive inertia from shapes. Joints sit at each child joint with
 * identity frames; every clinical axis of `AutoMovieEngineDefaultHumanoidRom`
 * becomes a physical axis along its `AutoMovieEngineHumanoidJointAxes`
 * direction with limits read through `AutoMovieEngineHumanoidRestFrame`, so the
 * physical zero is the T-pose. A drive's strength is the person's peak joint
 * torque where Harbo, Brincks and Andersen (2012) measured the motion, each
 * direction its own (`AutoMovieHumanJointStrength`): hip and knee flexion and
 * extension, ankle dorsi- and plantar flexion, shoulder abduction and
 * adduction, elbow and wrist flexion and extension; the hip's abduction,
 * adduction and rotations take McNabb et al.'s (2024) per-kilogram means
 * instead. The axes neither measured keep an unsourced placeholder, 50 N m per
 * downstream kilogram, still open. Every drive is critically damped on the
 * moment of inertia of the subtree it turns about its axis, kd = 2 sqrt(kp I).
 * The profile excludes contact between adjacent modules and among the palm and
 * digits of one hand. It also excludes each upper arm from the spine, the two
 * thighs from each other, and each thumb metacarpal from its own forearm. These
 * pairs can overlap near their joint roots in the stock pose or during ordinary
 * articulation. The exclusions apply to the named segment pairs throughout the
 * simulation.
 */
export namespace AutoMovieHumanCanonicalProfile {
  /**
   * Build the physical profile for a complete stock joint map at the canonical
   * T-pose. The shape set contains visible-body ring hulls and hand capsules.
   * Admitted foot supports are separate simulation-only contact shapes; they
   * contribute no mass. The profile combines segment inertias and sets joint
   * limits and drives on the canonical rest frames.
   *
   * @param joints Parent-first canonical rest joints, with centres, radii and
   *   any heel planes in metres.
   * @param mass Positive body mass in kilograms used to distribute segment
   *   masses.
   * @param id Identity carried by the returned profile.
   * @param person Sex, height in metres and mass in kilograms used by the
   *   joint-strength model.
   * @returns Segment shapes, mass properties, mechanical joints and explicit
   *   self-contact exclusions for the canonical body.
   * @throws If a canonical joint referenced by the profile or a required
   *   segment collider is missing.
   */
  export function build(
    joints: ReadonlyMap<string, IAutoMovieHumanCanonicalSolids.IJoint>,
    mass: number,
    id: string,
    person: IHumanJointStrengthPerson,
  ): IAutoMoviePhysicalProfile {
    return humanCanonicalProfileBuild(joints, mass, id, person);
  }
}
