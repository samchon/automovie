import type { IAutoMovieHingedArmSwivel } from "@automovie/interface";

import type { IPrepared as IPrepareHingedChainSourcePrepared } from "../hinged-arm-fit/prepare-hinged-chain-source/IPrepared";

/**
 * The swivel geometry of a chain toward a request.
 */
export type IHingedChainPosed = (
  at: IPrepareHingedChainSourcePrepared,
) => IAutoMovieHingedArmSwivel.IPreparedTarget;
