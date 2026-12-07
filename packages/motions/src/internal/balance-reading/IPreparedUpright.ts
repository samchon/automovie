import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/** Write the prepared unleaned posture while its fixed reach still applies. */
export type IPreparedUpright = (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture | undefined;
