import type {
  IAutoMovieShotMoment,
  IAutoMovieStagedMotion,
  IAutoMovieStagingReport,
} from "@automovie/interface";

import type { IFilmResult } from "../binding/IFilmResult";
import { prepareStagedInstant } from "./prepareStagedInstant";

/**
 * The second of a moment that a staging declares, without its offset.
 *
 * A negative pass counts back from the last pass that stands under the passes
 * before it, so -1 is the last one of the enclosing cycle.
 *
 * @param report Tells why an instant was not reached. Null when none is at hand.
 */
export function stagedInstant(
  motion: Pick<IAutoMovieStagedMotion, "instants" | "events">,
  report: Pick<IAutoMovieStagingReport, "statements"> | null,
  moment: Pick<IAutoMovieShotMoment, "path" | "passes" | "side">,
): IFilmResult<number> {
  return prepareStagedInstant(motion, report)(moment);
}
