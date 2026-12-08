import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { catchInterrupts } from "./catchInterrupts";

/** Keep the paired reception's 0.2 s pass and throw cuts. */
export const PAIRED_CATCH_INTERRUPTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  catchInterrupts(0.2);
