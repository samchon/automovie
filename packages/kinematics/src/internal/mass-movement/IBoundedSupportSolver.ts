import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedProjection } from "./IBoundedProjection";
import type { IBoundedReach } from "./IBoundedReach";
import type { ILevelPoint } from "./ILevelPoint";
import type { preparePyramidSeparation } from "./preparePyramidSeparation";

/**
 * Closure-owned prepared bounded-support solver sharing reusable CSC scatter plans and
 * symbolic `Quadratic.prepare` factorizations across feasibility, projection, and outline queries.
 *
 * Callable directly as a single-point feasibility check for callers expecting
 * `(question, line) => boolean`.
 */
export interface IBoundedSupportSolver {
  (
    question: IBearingQuestion,
    line: ILevelPoint,
    separate?: ReturnType<typeof preparePyramidSeparation>,
  ): boolean;
  readonly project: (
    question: IBearingQuestion,
    line: ILevelPoint,
  ) => IBoundedProjection;
  readonly search: (
    question: Pick<IBearingQuestion, "contacts" | "force" | "twist" | "tolerance">,
    about: IAutoMovieVector3,
    length: number,
    farthest: number,
    witnesses?: boolean,
  ) => (x: number, z: number) => IBoundedReach;
}
