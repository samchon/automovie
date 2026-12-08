import type { IAutoMovieMotionHumanAuditTangleModel } from "@automovie/interface";

import { prepareHumanLinkCertificateClearance } from "../../limb-chain-placement/prepareHumanLinkCertificateClearance";
import type { Depths } from "./Depths";
import type { EnteringPair as AutoMovieMotionHumanAuditTangleMarginEnteringPair } from "./EnteringPair";
import { prepareEnteringPairWith } from "./prepareEnteringPairWith";

/**
 * Read an addressed pair directly, like Bullet's contactPairTest. The
 * sphere and link certificates and the probe depth are shared with the grid.
 */
export function prepareEnteringPair(
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  i: number,
  o: IAutoMovieMotionHumanAuditTangleModel.IModel,
  j: number,
  target: Depths,
): AutoMovieMotionHumanAuditTangleMarginEnteringPair {
  return prepareEnteringPairWith(
    m,
    i,
    o,
    j,
    target,
    prepareHumanLinkCertificateClearance(m.parts[i]!, o.parts[j]!),
  );
}
