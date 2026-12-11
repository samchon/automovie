import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../../arm-placement/prepareHumanArmAnglesAngles";
import type { IPrior as IGestureHandsPrior } from "../../gesture-vocabulary/phrases/gesture-hands/IPrior";
import { planned as gestureHandsPlanned } from "../../gesture-vocabulary/phrases/gesture-hands/planned";
import { prepareWritten as gestureHandsPrepareWritten } from "../../gesture-vocabulary/phrases/gesture-hands/prepareWritten";
import { requireHumanValidation } from "../../human-refusal-diagnostics/requireHumanValidation";
import type { IBraceArms } from "./prepare-brace-arms/IBraceArms";

/** Prepare the arms rising from entry to the set goals and holding there. */
export function prepareBraceArms(
  scope: IBraceArms,
): ReturnType<typeof gestureHandsPrepareWritten> {
  const { context, body, end, set, bodyAt, requests }: IBraceArms = scope;
  const entryArms: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanArmAngles.IAngles
  > = {
    left: prepareHumanArmAnglesAngles("left")(context.entry.pose),
    right: prepareHumanArmAnglesAngles("right")(context.entry.pose),
  };
  const {
    share,
  }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function envelope(t: number): number {
    return share(t / set);
  }
  const planned: ReturnType<typeof gestureHandsPlanned> =
    gestureHandsPlanned(
      body,
      { start: 0, ready: set, relax: end, end },
      [
        { side: "left", begin: entryArms.left, rest: entryArms.left },
        { side: "right", begin: entryArms.right, rest: entryArms.right },
      ],
      (t: number): IGestureHandsPrior => {
        const posture: IAutoMovieMotionHumanPosture = bodyAt(t);
        return {
          posture,
          requests: requests(posture),
          envelope: envelope(t),
        };
      },
      envelope,
    );

  const arms: readonly IAutoMovieMotionHumanArmTrajectory.Played[] =
    requireHumanValidation(planned);
  const warnings: readonly IAutoMovieMotionError[] =
    planned.success ? planned.warnings ?? [] : [];
  for (const warning of warnings) context.notice?.(warning);
  return gestureHandsPrepareWritten(["left", "right"], arms);
}
