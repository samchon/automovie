import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { placeHumanHeight } from "./placeHumanHeight";

/**
 * Locate the lower pole of the patella on the fitted leg. Keep the
 * measured tapes in place if the intervening space is insufficient.
 *
 * @reference HUMAN_LEG_FORM uses 0.47 knee breadth for patellar height.
 */
export function placeHumanPatella(
  joints: readonly AutoMovieVector3Tuple[], knee: number, height: number,
  breadth: number, firstShin: number, notes: IAutoMovieConstructionDiagnostic[],
): number | undefined {
  const level = height - 0.235 * breadth;
  const pole = placeHumanHeight(joints, level);
  if (pole !== null && pole > knee && pole < firstShin) return pole;
  notes.push({
    node: "leg", contract: "the lower patellar pole lies before the tibial tuberosity",
    detail: `No lower pole at ${level} mm between knee ${knee} and first shin landmark ${firstShin}. Kept the measured sections.`,
  });
  return undefined;
}
