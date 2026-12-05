import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { interrupts as handspringInterrupts } from "../handspring/interrupts";

/**
 * Cancel table: the handspring's.
 */
export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
  handspringInterrupts;
