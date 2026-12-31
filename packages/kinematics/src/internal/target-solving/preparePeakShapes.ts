import { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import type { IPasses } from "../leg-solving/IPasses";
import { prepareShape } from "./prepareShape";

/**
 * Prepare eased-step shapers keyed by peak for one target-laying pass so `earliestShare`,
 * `straightLine`, and approach-rate helpers share one `prepareEasedStep(peak)` per peak
 * instead of recomputing bends and jerks on every call.
 *
 * Scoped to the caller's lifetime (never module-global). Custom `passes.shapeStep` spies
 * still receive every step query.
 */
export function preparePeakShapes(
  passes: Pick<IPasses, "shapeStep">,
): (peak: number) => ReturnType<typeof prepareShape> {
  if (passes.shapeStep !== AutoMovieKinematicsEasedStep.shape)
    return (peak: number) => prepareShape(passes, peak);
  const byPeak: Map<number, ReturnType<typeof prepareShape>> = new Map();
  return (peak: number): ReturnType<typeof prepareShape> => {
    let shaper: ReturnType<typeof prepareShape> | undefined = byPeak.get(peak);
    if (shaper === undefined) {
      shaper = prepareShape(passes, peak);
      byPeak.set(peak, shaper);
    }
    return shaper;
  };
}
