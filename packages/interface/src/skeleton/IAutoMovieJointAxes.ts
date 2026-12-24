import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieJointRotationOrder } from "./AutoMovieJointRotationOrder";
import type { AutoMovieJointTwistPlacement } from "./AutoMovieJointTwistPlacement";

/**
 * The bone-local axes the three clinical angles rotate about, so flexion stays
 * sagittal on a rig whose bone frames are not aligned to the default planes.
 *
 * A bone's own `axes` take precedence over a table that the caller hands over,
 * then `AutoMovieGeometryDefaultJointAxes`. Each axis is normalized before use; they
 * must be finite, longer than `1e-9`, and mutually orthogonal within `1e-6` of
 * dot product zero. Otherwise `normalizeJointAxes` throws,
 * `validateJointAxesBasis` reports an issue and `validateModel` refuses the
 * bone. `AutoMovieGeometryDefaultJointAxes` maps flexion to X, abduction to Z and
 * twist to Y; `AutoMovieGeometryHumanoidJointAxes` turns hip, ankle and toe
 * flexion to −X, so positive flexion swings the thigh forward and lifts the
 * toes.
 *
 * @todo Waits for the engine's one joint family, whose numbered coordinates
 *   each have an axis, a range and a unit. Then that joint replaces this type,
 *   and a clinical word is the label of a coordinate.
 */
export interface IAutoMovieJointAxes {
  /** Bone-local axis flexion turns about, the sagittal hinge. */
  flexion: IAutoMovieVector3;

  /** Bone-local axis abduction turns about, the frontal hinge. */
  abduction: IAutoMovieVector3;

  /** Bone-local axis twist turns about, the bone's long axis. */
  twist: IAutoMovieVector3;

  /**
   * Where axial rotation sits relative to the swing, fixing the legacy
   * composition order. Without `rotationOrder`, `proximal` (the default)
   * composes twist, abduction, flexion; `distal` composes abduction, flexion,
   * twist.
   */
  twistPlacement?: AutoMovieJointTwistPlacement;

  /**
   * Explicit clinical order; omit for the legacy order selected by
   * `twistPlacement`.
   */
  rotationOrder?: AutoMovieJointRotationOrder;
}
