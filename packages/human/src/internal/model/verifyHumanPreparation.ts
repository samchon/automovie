import type { IAutoMovieModelProducts } from "@automovie/interface";

import { humanBindFindings } from "./humanBindFindings";
import { humanSkinIdentity } from "./humanSkinIdentity";

/** Recompute the producer identity before consulting storage or starting a child. */
export function verifyHumanPreparation(
  preparation: IAutoMovieModelProducts.ISkinPreparation,
  digest: (input: unknown) => string,
): boolean {
  return preparation.identity === humanSkinIdentity({ digest }, preparation) &&
    humanBindFindings(preparation).length === 0;
}
