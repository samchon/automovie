import type { IAutoMovieHingedArmSpan } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { IHingedArmSpanChain } from "./IHingedArmSpanChain";
import { readHingedArmSpan } from "./readHingedArmSpan";

/**
 * Prepare the segment-length gate and the admitted chain's fixed span.
 */
export function prepareHingedArmSpan(
  chain: IHingedArmSpanChain,
): IAutoMovieHingedArmSpan.ISpan {
  const valid: boolean =
    AutoMovieCoreVector3.length(chain.midOffset) >= 1e-6 &&
    AutoMovieCoreVector3.length(chain.endOffset) >= 1e-6;
  return { valid, geometry: valid ? readHingedArmSpan(chain) : null };
}
