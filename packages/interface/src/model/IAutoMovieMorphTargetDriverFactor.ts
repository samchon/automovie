import type { IAutoMovieDrivenCurve } from "../core/IAutoMovieDrivenCurve";
import type { AutoMovieSkinJoint } from "../skeleton/AutoMovieSkinJoint";

/**
 * One pose-angle factor multiplied into a multi-axis morph target driver.
 *
 * Multiplied with the primary driver axis, as a combination corrective of
 * pose-space deformation is, so that it acts only when every participating
 * joint axis enters its supported region.
 */
export interface IAutoMovieMorphTargetDriverFactor {
  /** Humanoid bone or skeleton helper whose clinical angle supplies this factor. */
  bone: AutoMovieSkinJoint;

  /** Clinical axis read from that bone's joint pose, in degrees. */
  axis: "flexion" | "abduction" | "twist";

  /** Piecewise-linear map from the angle in degrees to a scalar multiplier. */
  curve: IAutoMovieDrivenCurve;
}
