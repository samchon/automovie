import type { IAutoMovieDrivenCurve } from "../core/IAutoMovieDrivenCurve";
import type { AutoMovieSkinJoint } from "../skeleton/AutoMovieSkinJoint";

/**
 * A factor of a morph target's weight that follows one clinical joint angle.
 *
 * The angle is the pose's for `bone` on `axis`, from its joints for a humanoid
 * bone or its helpers for a skeleton helper. A joint the pose does not list, or
 * a `null` axis, reads zero, and a joint listed twice reads its last entry.
 *
 * @todo Waits for the engine's one joint family, whose numbered coordinates
 *   each have an axis, a range and a unit. Then a factor reads one coordinate,
 *   and a clinical word is the label of a coordinate.
 */
export interface IAutoMovieMorphTargetJointFactor {
  /** Reads a joint angle. */
  type: "joint";

  /** Humanoid bone or skeleton helper whose angle is read. */
  bone: AutoMovieSkinJoint;

  /** Clinical axis read from that bone's joint pose, in degrees. */
  axis: "flexion" | "abduction" | "twist";

  /** Map from the angle in degrees to the factor, holding its end outputs. */
  curve: IAutoMovieDrivenCurve;
}
