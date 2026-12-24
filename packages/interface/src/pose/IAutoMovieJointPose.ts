import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";

/**
 * The articulation of a single joint, expressed as semantic clinical angles.
 *
 * This is the **LLM-facing** rotation primitive: the one thing the model
 * actually emits to move a body. It deliberately mirrors the axis decomposition
 * of {@link IAutoMovieJointConstraint} (flexion / abduction / twist) so a
 * generated angle can be validated against the joint's ROM by a direct,
 * per-axis comparison. The engine composes these three angles, about the bone's
 * local axes and on top of its rest transform, into the quaternion the renderer
 * consumes.
 *
 * Named degree axes let an author state an elbow bend as `{ bone:
 * "leftLowerArm", flexion: 90, abduction: null, twist: null }`. All three angle
 * members are required; null explicitly leaves an axis at rest.
 *
 * Each axis is number or null. Null keeps the axis at the rig's rest
 * orientation, which reads as its axis frame's `neutral`
 * (`IAutoMovieAxisFrame`), not as clinical zero. Where the rest pose is
 * not clinical zero, such as a hanging arm, null and 0 differ. On an immobile
 * constraint axis, AutoMovieGeometryRigOperations.prepareValidateJointRom admits
 * both null and numeric zero and refuses nonzero motion. These declared numeric
 * limits do not certify a complete anatomical or dynamic outcome.
 *
 * @todo Waits for the engine's one joint family, whose numbered coordinates
 *   each have an axis, a range and a unit. Then that joint replaces this type,
 *   and a clinical word is the label of a coordinate.
 */
export interface IAutoMovieJointPose {
  /** Which bone this articulation applies to. */
  bone: AutoMovieHumanoidBone;

  /** Sagittal degrees: flexion (+), extension (-); null is the rest angle. */
  flexion: number | null;

  /** Frontal degrees: abduction (+), adduction (-); null is the rest angle. */
  abduction: number | null;

  /** Axial degrees: external (+), internal (-); null is the rest angle. */
  twist: number | null;
}
