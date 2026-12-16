import type { IAutoMovieMotionHumanGrasp } from "@automovie/interface";

import type { IFitted } from "./IFitted";

/** The exact hand evaluator of one candidate in one ranking. */
export type GraspTrial = (key: IAutoMovieMotionHumanGrasp.IKey) => IFitted;
