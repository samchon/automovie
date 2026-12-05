import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";
import { JUMP_INTERRUPTS } from "../../jump/JUMP_INTERRUPTS";

/**
 * Cancel table: the jump's.
 */
export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
  JUMP_INTERRUPTS;
