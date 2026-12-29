import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieShotMoment,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";

import type { ICompiledScene } from "../binding/ICompiledScene";
import type { IFilmResult } from "../binding/IFilmResult";
import { refuse } from "../diagnostics/refuse";
import { stagedInstant } from "./stagedInstant";

/** The second of an endpoint that a staging declares, with its offset. */
export function stagedBound(
  { motion, report }: Pick<IAutoMovieStagingCompilation, "motion" | "report">,
  bound: IAutoMovieCompilerQueryContext.IData<IAutoMovieShotMoment>,
  scene: Pick<ICompiledScene, "instant" | "readReport">,
  onReport?: () => void,
): IFilmResult<number> {
  const found: IFilmResult<number> = stagedInstant(scene, motion, report, bound, onReport);
  if (!found.success) return found;
  const second: number = found.value + bound.offset;
  const { start, end } = motion.interval;
  if (second < start || second > end) return refuse("film.bind", "edit", ["offset"], bound.offset,
    "A second that the staging covers",
    `The moment comes at ${found.value} s and the offset leads to ${second} s. The staging runs from ${start} s to ${end} s.`,
    "Take an offset that stays inside the staging, or let the staging run longer.");
  return { success: true, value: second };
}
