import type { IAutoMovieLoftSectionSourceFamilyBasis } from "./IAutoMovieLoftSectionSourceFamilyBasis";
import type { IAutoMovieLoftSectionSourceFamilyNative } from "./IAutoMovieLoftSectionSourceFamilyNative";

/**
 * Complete native scalar or periodic basis endpoint jet already oriented into
 * the receiving station and phase chart. The native variant supplies four
 * extent jets and four shoulder jets. The basis variant supplies the order and
 * three complete coefficient rows. Use SectionSource.bind to associate the
 * family and its independent snapshot with a layer.
 */
export type IAutoMovieLoftSectionSourceFamily =
  | IAutoMovieLoftSectionSourceFamilyNative
  | IAutoMovieLoftSectionSourceFamilyBasis;
