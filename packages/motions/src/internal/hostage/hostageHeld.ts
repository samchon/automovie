import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanHostageHold, IAutoMovieMotionHumanPrepared, IAutoMovieMotionHumanPhases } from "@automovie/interface";
import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanMeeting } from "../../authoring/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";

/**
 * Be the hostage of a hold: keep the posture and step with the holder until
 * let go.
 */
export function hostageHeld(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHostageHold.IHeld>,
): IAutoMovieMotionHumanPrepared {
  const { partner, of } = context.params;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "waiting" | "held" | "loosed" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "waiting",
        length: {
          type: "at",
          time: AutoMovieMotionHumanMeeting.wait(context, {
            partner: of,
            event: "held",
            delay: 0,
          }),
        },
        still: true,
        event: false,
      },
      {
        name: "held",
        length: {
          type: "at",
          time: AutoMovieMotionHumanMeeting.wait(context, {
            partner: of,
            event: "loosed",
            delay: 0,
          }),
        },
      },
      { name: "loosed", length: 0.5 },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: {},
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanStep.follow(context, {
        phases,
        partner,
        start: "held",
        end: "loosed",
      }),
    ],
    decisive: "held",
  });
}
