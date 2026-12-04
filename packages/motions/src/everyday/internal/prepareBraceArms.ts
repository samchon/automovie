import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../../internal/arm-placement/prepareHumanArmAnglesAngles";
import type { braceBody } from "./braceBody";
import { gestureHands } from "./gestureHands";
import { prepareBraceHandTargets } from "./prepareBraceHandTargets";

/* Prepare the arms rising from entry to the set goals and holding there. */
export function prepareBraceArms(
  scope: IBraceArms,
): ReturnType<typeof gestureHands.prepareWritten> {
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
    gestureHands.planned(
      body,
      { start: 0, ready: set, relax: end, end },
      [
        { side: "left", begin: entryArms.left, rest: entryArms.left },
        { side: "right", begin: entryArms.right, rest: entryArms.right },
      ],
      (t: number): gestureHands.IPrior => {
        const posture: IAutoMovieMotionHumanPosture = bodyAt(t);
        return {
          posture,
          requests: requests(posture),
          envelope: envelope(t),
        };
      },
      envelope,
    );

  return gestureHands.prepareWritten(["left", "right"], arms);
}

/* The fixed stages of a brace's arm trajectory. */
interface IBraceArms {
  /*
   * The action's context.
   */
  context: IAutoMovieMotionHumanActionContext;

  /*
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /* The end and set key on the action's clock. */
  end: number;
  set: number;

  /* The posture before and the targets for the arm fit. */
  bodyAt: braceBody.BodyAt;
  requests: ReturnType<typeof prepareBraceHandTargets>;
}
