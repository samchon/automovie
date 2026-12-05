import type { IAutoMovieMotionHumanJacobian } from "@automovie/interface";

import { HUMAN_FIT_VARIABLES_BODY } from "../body-fit/variables/HUMAN_FIT_VARIABLES_BODY";

/*
 * A support planner's key postures (`support`): one solved on a stance's
 * contacts by the whole-body fit, and the trajectory between two of them.
 */

/**
 * The whole-body variables of a plan whose hands brace on a rigid aid frame:
 * every body variable but the root's roll. Unbraced, a lift key raises the
 * swing foot most cheaply by rolling the whole body about the stance foot
 * (7 degrees at the stock walker's lifts), which swings a shoulder 0.14 m
 * off the frame's rail. Walker users instead load and steady the trunk
 * through both arms on the frame (Bachschmidt, Harris and Simoneau 2001,
 * IEEE Trans Neural Syst Rehabil Eng 9:96), so a braced key lifts the foot
 * by the legs and keeps the trunk level.
 */
export const SUPPORT_KEY_BRACED: readonly IAutoMovieMotionHumanJacobian.IVariable[] =
  HUMAN_FIT_VARIABLES_BODY.filter(
    (v: IAutoMovieMotionHumanJacobian.IVariable): boolean =>
      !(v.kind === "heading" && v.axis === "roll"),
  );
