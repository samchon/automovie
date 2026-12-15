import type { IAutoMovieLoftSectionConnectSpanBasis } from "./IAutoMovieLoftSectionConnectSpanBasis";
import type { IAutoMovieLoftSectionConnectSpanMixed } from "./IAutoMovieLoftSectionConnectSpanMixed";
import type { IAutoMovieLoftSectionConnectSpanNative } from "./IAutoMovieLoftSectionConnectSpanNative";

/**
 * Declared generating laws on regular station intervals changed by
 * continuation, or by a feature line on its own station domain.
 */
export namespace IAutoMovieLoftSectionConnect {
  /**
   * Declared section-generating law on inclusive physical-station bounds in
   * millimetres. Native uses one scalar bridge. Basis selects the existing
   * periodic coefficient field. Mixed blends two laws, a native one and an
   * opposite one, with a quintic station weight whose first two derivatives
   * vanish at the ends of each ramp. Keep the records unchanged while
   * chain readers retain them. An omitted or empty list leaves original section
   * ownership in effect.
   */
  export type ISpan =
    | IAutoMovieLoftSectionConnectSpanNative
    | IAutoMovieLoftSectionConnectSpanBasis
    | IAutoMovieLoftSectionConnectSpanMixed;
}
