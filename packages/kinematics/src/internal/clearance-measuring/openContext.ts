import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { createContext } from "../motion-measuring/createContext";
import type { IWritingBase } from "../staged-motion/IWritingBase";
import { writeCurves } from "../staged-motion/writeCurves";

/**
 * See a movement that is still being solved as what every measure of a motion reads.
 *
 * What is wrong with its curves is told when the finished motion is written, and not each time
 * that a distance is asked.
 *
 * @param base What `prepareWriting` has found for this staging and these seconds, where somebody
 *   has it already.
 */
export function openContext(
  { pieces, schedule, staging }: Pick<AutoMovieKinematicsClearanceMeasuring.IMovement, "pieces" | "schedule" | "staging">,
  base?: IWritingBase,
): IMeasureContext {
  const { motion } = writeCurves(
    { staging, schedule, pieces, loose: [], events: [] },
    () => undefined,
    base,
  );
  return createContext({ staging, schedule, motion }, null);
}
