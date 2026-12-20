import type { IAutoMovieCompilerRegistry, IAutoMovieModelProducts, IAutoMovieModelReader, IAutoMovieResult } from "@automovie/interface";

import { humanBindFindings } from "./humanBindFindings";
import { humanFinding } from "./humanFinding";

/**
 * The retained skin palette groups each foot's five toe roots and derives
 * upperChest from a template. Neither operation identifies an anatomical
 * control in the observed skeleton. Keep both losses visible to the caller.
 */
export function skinRegistrationFailure(
  preparation: IAutoMovieModelProducts.ISkinPreparation,
  producer: "human.skin" | "human.encodeSkin",
): IAutoMovieResult.IFailure<null, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>> {
  const errors: ReturnType<typeof humanFinding>[] = humanBindFindings(preparation);
  if (!preparation.bind)
    errors.push(humanFinding(producer, "unsupported", ["human", "observations"],
      "paired native bind and T stations", "No native bind posture was registered."));
  if (preparation.construction.construction === "cage")
    errors.push(humanFinding(producer, "unsupported", ["construction"],
      "registered cage ports with oriented edge correspondence", "Missing cage charts and surviving vertex identities."));
  else
    errors.push(humanFinding(producer, "unsupported", ["human", "observations"],
      "conic surface charts registered to the observed joint frames",
      "The body-law surface uses its own anatomical landmarks, including a separately calibrated head pivot."));
  errors.push(humanFinding(producer, "unsupported", ["human", "observations"],
    "a registered thoracic palette correspondence and per-toe weight transfer",
    "The retained palette derives upperChest and groups each foot's five toe roots into a single pivot."));
  return { success: false, value: null, errors };
}
