import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
} from "../../authoring/index";
import type { AutoMovieMotionHumanLedge } from "../../climbing/AutoMovieMotionHumanLedge";
import type { AscentInstant } from "./AscentInstant";
import { GRIP } from "./GRIP";
import { OTHER_SIDE } from "./OTHER_SIDE";

/** Author the support transfer shared by both ledge finishes. */
export function ascend(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLedge.IAscent>,
  family: "mantle" | "climbUp",
  ends: "crouched" | "standing",
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.base(context, ["hanging"]);
  const {
    grips,
    feet,
    lead,
    pull,
    step,
    follow,
    transfer,
    settle,
    pressPose,
    stepPose,
    transferPose,
    finishPose,
  }: AutoMovieMotionHumanLedge.IAscent = context.params;
  const trailing: AutoMovieHumanSide = OTHER_SIDE[lead];
  const phases: IAutoMovieMotionHumanPhases<AscentInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "pull", length: pull, event: false, fixed: true },
        { name: "pressed", length: step, fixed: true },
        { name: "leadFootDown", length: follow, fixed: true },
        { name: "bothFeetDown", length: transfer, fixed: true },
        { name: "handsFree", length: settle, fixed: true },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.support(context, {
      phases,
      contacts: [
        {
          effector: GRIP.left,
          target: grips.left,
          kind: "grip",
          end: "handsFree",
        },
        {
          effector: GRIP.right,
          target: grips.right,
          kind: "grip",
          end: "handsFree",
        },
        {
          effector: { type: "foot", side: lead },
          target: feet[lead],
          start: "leadFootDown",
        },
        {
          effector: { type: "foot", side: trailing },
          target: feet[trailing],
          start: "bothFeetDown",
        },
      ],
      keys: [
        { time: "pressed", posture: pressPose },
        { time: "leadFootDown", posture: stepPose },
        { time: "bothFeetDown", posture: transferPose },
        { time: "handsFree", posture: transferPose },
        { time: "end", posture: finishPose, stop: true },
      ],
      balance: "free",
      ends,
    }),
    parts: [],
    family,
    decisive: "bothFeetDown",
  });
}
