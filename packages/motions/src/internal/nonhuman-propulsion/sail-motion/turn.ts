import { AutoMovieEngineMotionSail, type IAutoMovieEngineRefusal } from "@automovie/engine";
import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";

/**
 * Prepare a tack through the wind or a jibe through the downwind heading.
 *
 * The shortest turn must cross the wind at the bow or stern. The plan gives
 * the boom crossing and end in film seconds and reads attitude at any second.
 *
 * @see {@link https://github.com/samchon/automovie/blob/ef3713dcc0c6a54f1dff9d9ba1bf6167c6ca1929/packages/engine/src/motion/AutoMovieEngineMotionSail.ts | Sail turn and film-clock contract}
 * @see {@link https://www.sailing.org/inside-world-sailing/rules-regulations/racingrules | World Sailing Racing Rules 2025–2028, Appendix C rule 13}
 * @returns The turn or a size, luff or capsize refusal. For luff, choose
 *   drawing endpoint headings on opposite sides of the crossing. For a
 *   capsize refusal on `rate`, reduce the turn rate.
 */
export function turn(
  props: AutoMovieEngineMotionSail.ITurn,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionSail.ITurnPlan>
  | IAutoMovieEngineRefusal<AutoMovieEngineMotionSail.RefusalKind> {
  return AutoMovieEngineMotionSail.turn(props);
}
