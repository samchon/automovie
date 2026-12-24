import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieShotBound,
  IAutoMovieShotFrame,
  IAutoMovieShotSecond,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";

import type { IFilmResult } from "../binding/IFilmResult";
import { refuse } from "../diagnostics/refuse";
import { stagedInstant } from "./stagedInstant";

/** The second of an endpoint that a staging declares, with its offset. */
export function stagedBound(
  { motion, report }: Pick<IAutoMovieStagingCompilation, "motion" | "report">,
  bound: IAutoMovieCompilerQueryContext.IData<Exclude<IAutoMovieShotBound, IAutoMovieShotSecond | IAutoMovieShotFrame>>,
): IFilmResult<number> {
  if (bound.type !== "moment") return refuse("film.bind", "edit", [], bound, "A moment, a second or a frame",
    "The scene names a staging. It has moments, and no instants or cues of a performance.",
    "Name the statement by its ids and passes, and the side of it that counts.");
  const found: IFilmResult<number> = stagedInstant(motion, report, bound);
  if (!found.success) return found;
  const second: number = found.value + bound.offset;
  const { start, end } = motion.interval;
  if (second < start || second > end) return refuse("film.bind", "edit", ["offset"], bound.offset,
    "A second that the staging covers",
    `The moment comes at ${found.value} s and the offset leads to ${second} s. The staging runs from ${start} s to ${end} s.`,
    "Take an offset that stays inside the staging, or let the staging run longer.");
  return { success: true, value: second };
}
