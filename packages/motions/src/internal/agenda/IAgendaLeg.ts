import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

/**
 * The seconds actor `subject` takes to walk from one named place to another,
 * leaving at agenda second `at`, or the findings of a walk it cannot make.
 * `planAgenda` reads each walk once.
 */
export type IAgendaLeg = (
  subject: string,
  from: string,
  to: string,
  at: number,
) => IAutoMovieResult<number, IAutoMovieError, null>;
