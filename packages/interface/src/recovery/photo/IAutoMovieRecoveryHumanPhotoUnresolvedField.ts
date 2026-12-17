import type { AutoMovieRecoveryHumanPhotoField } from "./AutoMovieRecoveryHumanPhotoField";

/**
 * A measure the photos leave without a value or ratio. The Human resolver
 * supplies its default.
 */
export interface IAutoMovieRecoveryHumanPhotoUnresolvedField {
  /** Unresolved discriminant. */
  type: "unresolved";

  /** The measure. */
  field: AutoMovieRecoveryHumanPhotoField;

  /**
   * Why the measure has no value.
   *
   * - `unobserved`: no photo marks the measure with the levels it needs, such
   *   as a height without its photo's floor. Another photo that shows them
   *   resolves it.
   * - `unscaled`: photos mark it, but none has a reference, a known stature
   *   with its vertex and floor, or a vertex and floor for a ratio. A
   *   reference, or the vertex and floor, resolves it.
   */
  reason: "unobserved" | "unscaled";
}
