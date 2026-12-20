import type { IAutoMovieCompilerRegistry, IAutoMovieModelProducts, IAutoMovieModelReader, IAutoMovieResult } from "@automovie/interface";

import { humanBindFindings } from "./humanBindFindings";
import { humanFinding } from "./humanFinding";

/**
 * A direct cage needs measured sections before it has any skin rows.
 * The conic producer has separate chart and palette dependencies.
 */
export function skinRegistrationFailure(
  preparation: IAutoMovieModelProducts.ISkinPreparation,
  producer: "human.skin" | "human.encodeSkin",
): IAutoMovieResult.IFailure<null, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>> {
  const errors: ReturnType<typeof humanFinding>[] = humanBindFindings(preparation);
  if (!preparation.bind)
    errors.push(humanFinding(producer, "unsupported", ["human", "observations"],
      "paired native bind and T stations", "No native bind posture was registered."));
  if (preparation.construction.construction === "cage") {
    errors.push(humanFinding(producer, "unsupported", ["human", "observations"],
      "registered anatomical components and oriented section landmarks",
      "The station frames and calipers alone do not identify the skin triangles cut by each limb or digit."));
    errors.push(humanFinding(producer, "unsupported", ["construction"],
      "matched branch ports and directed facial boundary loops",
      "Aligned tube sections do not define the branch junctions, eyelid margins or oral opening."));
    return { success: false, value: null, errors };
  }
  errors.push(humanFinding(producer, "unsupported", ["human", "observations"],
    "conic surface charts registered to the observed joint frames",
    "The body-law surface uses its own anatomical landmarks, including a separately calibrated head pivot."));
  errors.push(humanFinding(producer, "unsupported", ["human", "observations"],
    "a registered thoracic palette correspondence and per-toe weight transfer",
    "The retained palette derives upperChest and groups each foot's five toe roots into a single pivot."));
  return { success: false, value: null, errors };
}
