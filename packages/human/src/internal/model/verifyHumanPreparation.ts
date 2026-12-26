import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import { checkHumanPartFactorySelections } from "../profile-loft/checkHumanPartFactorySelections";
import { humanBindFindings } from "./humanBindFindings";
import { humanSkinIdentity } from "./humanSkinIdentity";

/** Recompute the producer identity before consulting storage or starting a child. */
export function verifyHumanPreparation(
  preparation: IAutoMovieModelProducts.ISkinPreparation,
  digest: (input: unknown) => string,
  factories?: IAutoMovieHumanPartFactories,
): boolean {
  return preparation.identity === humanSkinIdentity({ digest }, preparation) &&
    checkHumanPartFactorySelections(preparation.parameters.design?.parts, factories).length === 0 &&
    humanBindFindings(preparation).length === 0;
}
