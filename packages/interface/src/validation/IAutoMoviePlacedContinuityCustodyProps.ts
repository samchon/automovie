import type { IAutoMoviePlacedContinuity } from "./IAutoMoviePlacedContinuity";

/** A custody requirement: who may hold the prop at this instant. */
export interface IAutoMoviePlacedContinuityCustodyProps
  extends IAutoMoviePlacedContinuity.IPropsBase {
  /** Check the holder relation under the active authored custody requirement. */
  readonly kind: "custody";

  /**
   * The allowed holders at this exact instant. Null explicitly permits a free
   * prop.
   */
  readonly allowed: readonly (string | null)[];

  /**
   * Actual stable holder identity or null when known free. Omitted when the
   * owner could not be observed.
   */
  readonly holder?: string | null;
}
