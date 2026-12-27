import { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import type { IPasses } from "../leg-solving/IPasses";
import { prepareEasedStep } from "../path-timing/prepareEasedStep";

/**
 * Shape several steps of one peak.
 *
 * The bends of a step depend on its peak alone, so the service itself prepares them once
 * for all of them. Any other pass is asked for each step.
 */
export function prepareShape(
  passes: Pick<IPasses, "shapeStep">,
  peak: number,
): ReturnType<typeof prepareEasedStep> {
  return passes.shapeStep === AutoMovieKinematicsEasedStep.shape
    ? prepareEasedStep(peak)
    : (meets) => passes.shapeStep({ peak, meets });
}
