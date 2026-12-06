import type { IAutoMovieMotionWarp } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

import type { AutoMovieEngineMotionWarp } from "../../motion/AutoMovieEngineMotionWarp";

/**
 * Admit a landing correction within its stretch and turn limits.
 */
export function warpAdmit(
  warp: IAutoMovieMotionWarp.IDisplacement,
  travel: number,
  limits: AutoMovieEngineMotionWarp.IAdmitLimits,
): AutoMovieEngineMotionWarp.IAdmitted | AutoMovieEngineMotionWarp.IRefused {
  const asked: number = AutoMovieEngineVector3.length(warp.translation);
  const reach: number = limits.stretch * travel;
  if (asked > reach)
    return { success: false, type: "stretch", asked, limit: reach };
  const turn: number = Math.abs(warp.yaw);
  if (turn > limits.turn)
    return {
      success: false,
      type: "turn",
      asked: turn,
      limit: limits.turn,
    };
  return { success: true };
}
