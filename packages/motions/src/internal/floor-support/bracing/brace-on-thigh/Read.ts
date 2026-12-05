import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IBrace as IBraceOnThighBrace } from "./IBrace";

/**
 * A reader of the braced palm on a posture at an action second.
 */
export type Read = (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IBraceOnThighBrace;
