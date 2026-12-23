import type { IAutoMovieHingedArmSpan } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { IHingedArmSpanChain } from "./IHingedArmSpanChain";
import { readHingedArmSpan } from "./readHingedArmSpan";

/**
 * Prepare the segment gate and the admitted chain's fixed span. A segment without
 * length has no direction.
 */
export function prepareHingedArmSpan(
  chain: IHingedArmSpanChain,
): IAutoMovieHingedArmSpan.ISpan {
  const valid: boolean =
    AutoMovieGeometryVector3.length(chain.midOffset) > 0 &&
    AutoMovieGeometryVector3.length(chain.endOffset) > 0;
  return { valid, geometry: valid ? readHingedArmSpan(chain) : null };
}
