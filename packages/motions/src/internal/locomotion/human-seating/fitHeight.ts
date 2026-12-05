import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

/** The upper trial at a signed crossing of the pelvis bearing height. */
export function fitHeight(
  props: IAutoMovieMotionHumanBase.ISeatHeight,
): number | undefined {
  const { low, high }: IAutoMovieMotionHumanBase.ISeatHeight = props;
  if (!(low.clearance <= 0 && high.clearance > 0)) return undefined;
  return AutoMovieEngineMath.bracketedCrossing({
    f: props.clearance,
    low: low.height,
    high: high.height,
    known: { low: low.clearance, high: high.clearance },
    past: (clearance: number): boolean => clearance > 0,
    tolerance: props.tolerance,
  }).high;
}
