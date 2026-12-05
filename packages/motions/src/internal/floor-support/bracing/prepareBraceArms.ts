import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../../arm-placement/prepareHumanArmAnglesAngles";
import { prepareBraceHandTargets } from "../../body-kinematics/prepareBraceHandTargets";
import { prepareWritten as gestureHandsPrepareWritten } from "../../gesture-vocabulary/phrases/gesture-hands/prepareWritten";
import { planned as gestureHandsPlanned } from "../../gesture-vocabulary/phrases/gesture-hands/planned";
import type { IPrior as IGestureHandsPrior } from "../../gesture-vocabulary/phrases/gesture-hands/IPrior";
import type { BodyAt as BraceBodyBodyAt } from "./brace-body/BodyAt";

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
  const arms: readonly IAutoMovieMotionHumanArmTrajectory.Played[] =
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

  return gestureHandsPrepareWritten(["left", "right"], arms);
}

/** The fixed stages of a brace's arm trajectory. */
interface IBraceArms {
  /**
   * The action's context.
   */
  context: IAutoMovieMotionHumanActionContext;

  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /** The end and set key on the action's clock. */
  end: number;
  set: number;

  /** The posture before and the targets for the arm fit. */
  bodyAt: BraceBodyBodyAt;
  requests: ReturnType<typeof prepareBraceHandTargets>;
}
