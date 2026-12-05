import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import type {
  IHumanLinkCertificateSolid as ISolid,
} from "./IHumanLinkCertificateSolid";

/** One model segment's probe offset and solid readers in collider order. */
export function prepareHumanLinkCertificateSegment(
  part: IAutoMovieMotionHumanAuditTangleModel.IPart,
): { offset: number; solids: readonly ISolid[] } {
  return { offset: part.offset, solids: part.shapes.map(prepareSolid) };
}

/**
 * Keep a malformed solid's refusal at the ordered read that reaches it.
 */
function prepareSolid(shape: IAutoMoviePhysicalShape): ISolid {
  try {
    return AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape);
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}
