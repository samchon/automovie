import type { IAutoMovieResolveShadowProfile } from "./IAutoMovieResolveShadowProfile";

/** The supported effective policy and its shadow casters. */
export interface IAutoMovieResolveShadowProfileResolved {
  /**
   * Policy is supported; does not independently validate all light scalar
   * fields.
   */
  success: true;
  /** Effective global shadow enablement, including the legacy true default. */
  enabled: boolean;
  /** Effective filtering mode after the pcfSoft-to-pcf fallback. */
  type: "pcf" | "vsm";
  /**
   * New list in light order; empty when disabled, excluding area/noncasting
   * lights.
   */
  casters: IAutoMovieResolveShadowProfile.ICaster[];
  /** Successful resolution emits no policy-violation array. */
  violations?: undefined;
}
