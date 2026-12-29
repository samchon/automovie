import type {
  IAutoMovieShotMoment,
  IAutoMovieStagedMotion,
  IAutoMovieStagingReport,
} from "@automovie/interface";

import type { ICompiledScene } from "../binding/ICompiledScene";
import type { IFilmResult } from "../binding/IFilmResult";
import { prepareStagedInstant } from "./prepareStagedInstant";

/**
 * The second of a moment that a staging declares, without its offset.
 *
 * A negative pass counts back from the last pass that stands under the passes
 * before it, so -1 is the last one of the enclosing cycle.
 *
 * @param scene Retains the lookup for this particular compilation and its report.
 * @param report Tells why an instant was not reached. Null when none is at hand.
 */
export function stagedInstant(
  scene: Pick<ICompiledScene, "instant" | "readReport">,
  motion: Pick<IAutoMovieStagedMotion, "instants" | "events">,
  report: Pick<IAutoMovieStagingReport, "statements"> | null,
  moment: Pick<IAutoMovieShotMoment, "path" | "passes" | "side">,
  onReport?: () => void,
): IFilmResult<number> {
  scene.instant ??= prepareStagedInstant(motion, scene.readReport ?? report);
  return scene.instant(moment, onReport);
}
