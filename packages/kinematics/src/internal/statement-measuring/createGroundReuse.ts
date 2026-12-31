import { prepareWeights } from "../tree-sweep/prepareWeights";
import type { IGroundReuse } from "./IGroundReuse";

/** Keep the prepared data of one immutable play or statement sweep. */
export function createGroundReuse(): IGroundReuse {
  return {
    staging: undefined,
    projectedFrames: undefined,
    bodiesWithLines: undefined,
    weigh: prepareWeights(),
    keptCache: undefined,
  };
}
