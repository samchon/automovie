import type { IAutoMovieConstraintViolation } from "../validation/IAutoMovieConstraintViolation";

/** The policy was refused because an enabled point light uses VSM. */
export interface IAutoMovieResolveShadowProfileRefused {
  /** Enabled point-light VSM was refused; inspect source-path violations. */
  success: false;
  /**
   * New violations in input order, pointing to each unsupported light's
   * castShadow.
   */
  violations: IAutoMovieConstraintViolation[];
  /** No supported enabled-state result is emitted on refusal. */
  enabled?: undefined;
  /** No supported normalized filter result is emitted on refusal. */
  type?: undefined;
  /** No costable caster list is emitted on refusal. */
  casters?: undefined;
}
