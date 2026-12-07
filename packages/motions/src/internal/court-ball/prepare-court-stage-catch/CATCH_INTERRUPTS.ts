import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { catchInterrupts } from "./catchInterrupts";

/** Continue with the ball once the incoming motion has been absorbed. */
export const CATCH_INTERRUPTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  catchInterrupts();
