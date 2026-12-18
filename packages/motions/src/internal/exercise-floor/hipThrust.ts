import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPartStanceSupport,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanMat } from "../../templates/activity/exercise/AutoMovieMotionHumanMat";
import { performLayered } from "../layered-action/performLayered";
import type { IMatPose } from "./IMatPose";
import { MAT_POSES } from "./MAT_POSES";
import { matStances } from "./matStances";

/** Lower the upper back onto a bench edge, extend the hips and stand again. */
export function hipThrust(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanMat.IHipThrust>,
): ReturnType<typeof performLayered> {
  const { on, enter, rise, lower, recover, loweredAngle, count, hold = 0 }: AutoMovieMotionHumanMat.IHipThrust =
    context.params;
  const down: IAutoMovieMotionHumanLieDown.IPose = {
    ...MAT_POSES.hook,
    pitch: -90 + loweredAngle,
  };
  const operation: IAutoMovieMotionHumanPartStanceSupport =
    AutoMovieMotionHumanBase.support({
      on,
      stances: [
        {
          contacts: [BACK, ...FEET.map((foot) => ({ ...foot, step: true }))],
          prefer: down,
          duration: enter,
          event: "benchOn",
        },
        ...matStances.repeat(
          count,
          [
            {
              name: "thrust",
              contacts: [BACK, ...FEET],
              ...OPEN,
              seconds: rise,
              top: true,
            },
            {
              name: "lower",
              contacts: [BACK, ...FEET],
              prefer: down,
              seconds: lower,
            },
          ],
          hold,
        ),
        {
          contacts: FEET,
          free: ["back"],
          prefer: MAT_POSES.stood,
          duration: recover,
          event: "stood",
        },
      ],
      ends: { kind: "standing" },
    });
  return performLayered<string>(context, {
    timing: {
      phases: [
        {
          name: "support",
          length: { type: "operation", operation },
          fixed: true,
          event: false,
        },
      ],
    },
    body: [operation],
    decisive: `thrust${count}`,
  });
}

/** The upper back on the bench edge. */
const BACK: IAutoMovieMotionHumanSupport.IContact = {
  part: "back",
  kind: "bear",
  target: "on",
};

/** Both feet on the floor. */
const FEET: readonly IAutoMovieMotionHumanSupport.IContact[] = [
  { part: "leftFoot", kind: "bear" },
  { part: "rightFoot", kind: "bear" },
];

/** The trunk level from the bench, the thighs and the shanks as the bridge holds them. */
const OPEN: IMatPose = {
  shape: [{ type: "trunk", elevation: 0 }],
  prefer: {
    joints: {
      ...MAT_POSES.bridged.joints,
      leftLowerLeg: [90, 0, 0],
      rightLowerLeg: [90, 0, 0],
    },
  },
};
