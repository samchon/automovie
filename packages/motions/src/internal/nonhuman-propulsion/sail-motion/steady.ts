import { AutoMovieEngineMotionSail, type IAutoMovieEngineRefusal } from "@automovie/engine";
import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";

/**
 * Prepare the speed, leeway, heel and sail trim on one heading.
 *
 * Use a constant true wind in world metres per second along the direction
 * it blows. The result is a visual equilibrium estimate.
 *
 * @see {@link https://github.com/hrosailing/hrosailing/blob/c5ac7569070663f701f83b9c7d09eafa81a4f541/hrosailing/core/computing.py#L77 | hrosailing, true-to-apparent wind conversion}
 * @returns The equilibrium or a size, luff or capsize refusal. For luff,
 *   choose a heading in the reported range. For capsize, reef or bear away.
 */
export function steady(
  props: AutoMovieEngineMotionSail.ISail,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionSail.ISteady>
  | IAutoMovieEngineRefusal<AutoMovieEngineMotionSail.RefusalKind> {
  return AutoMovieEngineMotionSail.steady(props);
}
