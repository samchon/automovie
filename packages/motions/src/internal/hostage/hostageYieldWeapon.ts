import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDisarm,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanMeeting } from "../../authoring/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../authoring/AutoMovieMotionHumanPose";

/**
 * Be disarmed: the armed forearm turns with the defender's lever, and the
 * hand opens as the defender takes the weapon.
 */
export function hostageYieldWeapon(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDisarm.IYield>,
): IAutoMovieMotionHumanPrepared {
  const { partner, of, prop, armed } = context.params;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "waiting" | "gripped" | "opening" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "waiting",
        length: {
          type: "at",
          time: AutoMovieMotionHumanMeeting.wait(context, {
            partner: of,
            event: "gripped",
            delay: 0,
          }),
        },
        still: true,
        event: false,
      },
      {
        name: "gripped",
        length: {
          type: "at",
          time: AutoMovieMotionHumanMeeting.wait(context, {
            partner: of,
            event: "taken",
            delay: 0,
          }),
        },
      },
      { name: "opening", length: 0.4, event: false },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: {},
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanPose.add(context, {
        phases,
        start: "gripped",
        end: "end",
        angles:
          armed === "left"
            ? { leftLowerArm: [0, 0, 70] }
            : { rightLowerArm: [0, 0, -70] },
      }),
      AutoMovieMotionHumanCustody.cede(context, {
        phases,
        prop,
        to: partner,
        time: "opening",
      }),
    ],
    decisive: "released",
  });
}
