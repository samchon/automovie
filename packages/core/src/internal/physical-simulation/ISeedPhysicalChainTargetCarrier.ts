import type { IAutoMoviePhysicalJoint } from "@automovie/interface";

import type { ISeedPhysicalChainTargetCarrierAxis } from "./ISeedPhysicalChainTargetCarrierAxis";

export interface ISeedPhysicalChainTargetCarrier {
  joint: IAutoMoviePhysicalJoint;
  axes: readonly ISeedPhysicalChainTargetCarrierAxis[];
}
