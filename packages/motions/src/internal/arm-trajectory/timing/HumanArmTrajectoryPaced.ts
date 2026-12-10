import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IContext as IHumanArmTrajectoryModelContext } from "../human-arm-trajectory-model/IContext";
import type { IArm as IHumanArmTrajectoryArm } from "../human-arm-trajectory/IArm";
import type { IMirrorTold as IHumanArmTrajectoryMirrorTold } from "../human-arm-trajectory/IMirrorTold";
import type { IHumanArmTrajectoryStretchContext } from "./IHumanArmTrajectoryStretchContext";
import type { IHumanArmTrajectoryStretchGrid } from "./IHumanArmTrajectoryStretchGrid";
import type { IHumanArmTrajectoryStretchSolution } from "./IHumanArmTrajectoryStretchSolution";
import type { IHumanArmTrajectoryTiming } from "./IHumanArmTrajectoryTiming";
import { closeHumanArmPaceDuration } from "./closeHumanArmPaceDuration";
import { isHumanArmTrajectoryStretchAdmitted } from "./isHumanArmTrajectoryStretchAdmitted";
import { optimiseHumanArmTrajectoryStretch } from "./optimiseHumanArmTrajectoryStretch";
import { prepareHumanArmTrajectoryTiming } from "./prepareHumanArmTrajectoryTiming";
import { prepareReadHumanArmPaceSlower } from "./prepareReadHumanArmPaceSlower";

/**
 * The refusal for time of a span whose solve the law's own pace holds off: the
 * same problem solved again from the same start with the speed bound lifted
 * (each probe's pace unbounded), and, where that path meets every other term,
 * the span it needs at the law's pace, `readHumanArmPaceSlower` of its played frames,
 * refused for its duration with the path handed on (`IMirrorTold.state`) so the
 * law re-times its action (TOPP-RA, `prepareHumanArmTrajectoryTiming`) and the replan
 * starts from it: the same path over a longer span moves within the bound
 * (Hollerbach and Flash 1982, Biol Cybern 44:67). None where the path misses
 * another term without the bound too: the refusal is then the region's.
 * Parameter grid: The span's frame grid and readers.
 * Parameter refused: The refused solution on its refined knots.
 * Returns: The refusal for time and the path handed on; none where the pace is
 * not what binds.
 */
export function HumanArmTrajectoryPaced(
  grid: IHumanArmTrajectoryStretchGrid,
  refused: IHumanArmTrajectoryStretchSolution,
): IPaced | undefined {
  function free(c: IHumanArmTrajectoryModelContext): IHumanArmTrajectoryModelContext {
    return {
      ...c,
      speed: (): number => Infinity,
    };
  }
  const loose: IHumanArmTrajectoryStretchSolution = optimiseHumanArmTrajectoryStretch(
    {
      ...grid,
      contextOf: (...args: Parameters<IHumanArmTrajectoryStretchContext>): IHumanArmTrajectoryModelContext =>
        free(grid.contextOf(...args)),
      fine: free(grid.fine),
    },
    { ...refused, context: free(refused.context) },
    refused.x,
    undefined,
    refused.pinned,
  );
  if (!isHumanArmTrajectoryStretchAdmitted(loose)) return undefined;
  const at: readonly number[] = loose.context.times;
  const span: number = at[at.length - 1]! - at[0]!;
  const timing: IHumanArmTrajectoryTiming =
    prepareHumanArmTrajectoryTiming(grid.fine)(loose.played.x);
  if (!timing.success) return undefined;
  const least: number = timing.timed.times.at(-1)!;
  const factor: number | undefined =
    prepareReadHumanArmPaceSlower(grid.fine)(loose.played.x);
  if (factor === undefined) return undefined;
  return {
    state: { times: [...at], x: loose.x, penalty: loose.penalty },
    refusal: new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "duration",
      value: span,
      feasible: {
        kind: "range",
        minimum: closeHumanArmPaceDuration(Math.max(least, span * factor)),
        maximum: null,
        unit: "s",
      },
      reason: `the path of the ${loose.problem.arms.map((a: IHumanArmTrajectoryArm): string => a.side).join(" and ")} arm over the action moves faster than the law's own pace`,
      fix: "give the action more time",
    }),
  };
}

/**
 * A span the law's own pace holds off: the refusal for time, and the path the
 * law re-times its action from.
 */
interface IPaced {
  state: NonNullable<IHumanArmTrajectoryMirrorTold["state"]>;
  refusal: AutoMovieMotionHumanRefusal;
}
