import type { IGarmentCoverageRequirement } from "./IGarmentCoverageRequirement";
import type { IGarmentInterval } from "./IGarmentInterval";

/** Regions to certify and the permitted placement of every fitted layer. */
export interface IGarmentCoverageSpecification {
  requirements: IGarmentCoverageRequirement[];

  /**
   * Permitted gap in metres between the skin and a layer along the skin's
   * outward normal. A positive minimum keeps an opaque layer separable from
   * the skin at delivery depth precision. The maximum bounds a fitted layer.
   */
  standoff: IGarmentInterval;
}
