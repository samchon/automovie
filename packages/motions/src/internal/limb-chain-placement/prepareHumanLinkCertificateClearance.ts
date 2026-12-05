import type {
  IAutoMovieMotionHumanAuditTangleModel,
} from "@automovie/interface";

import {
  prepareHumanLinkCertificatePair,
} from "./prepareHumanLinkCertificatePair";
import {
  prepareHumanLinkCertificateSegment,
} from "./prepareHumanLinkCertificateSegment";

/**
 * How far two placed segments stand clear of each other's probes, both ways:
 * the least distance between their shapes less the larger of their probes'
 * offsets, so no probe of either lies inside the other while it is positive,
 * nor enters it while the two travel less than it. An unresolved separation
 * can yield negative infinity.
 * Parameter aPart: One segment of the tangle model.
 * Parameter bPart: The other.
 * Returns: The reader of the metres from the two segments, placed.
 */
export function prepareHumanLinkCertificateClearance(
  aPart: IAutoMovieMotionHumanAuditTangleModel.IPart,
  bPart: IAutoMovieMotionHumanAuditTangleModel.IPart,
): ReturnType<typeof prepareHumanLinkCertificatePair> {
  return prepareHumanLinkCertificatePair(
    prepareHumanLinkCertificateSegment(aPart),
    prepareHumanLinkCertificateSegment(bPart),
  );
}
