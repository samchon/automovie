import type { IAutoMovieModelProducts } from "@automovie/interface";

import { checkHumanEarFactorySelections } from "../profile-loft/face/checkHumanEarFactorySelections";
import { humanBindFindings } from "./humanBindFindings";
import { humanSkinIdentity } from "./humanSkinIdentity";

/** Recompute the producer identity before consulting storage or starting a child. */
export function verifyHumanPreparation(
  preparation: IAutoMovieModelProducts.ISkinPreparation,
  digest: (input: unknown) => string,
): boolean {
  return preparation.identity === humanSkinIdentity({ digest }, preparation) &&
    checkHumanEarFactorySelections(preparation.parameters.design?.parts?.ears).length === 0 &&
    humanBindFindings(preparation).length === 0;
}
