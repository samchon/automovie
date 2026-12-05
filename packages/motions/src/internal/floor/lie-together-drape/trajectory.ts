import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";
import { trajectoryArmGoal } from "../../arm-placement/trajectoryArmGoal";

import type { ITrajectory as ILieTogetherDrapeTrajectory } from "./ITrajectory";

/**
 * The lying plan with the free arm laid onto its rest as one trajectory, the hand
 * bearing on the partner from the settle.
 * Parameter props: The plan, the rest and the trajectory's span.
 * Returns: The traced plan.
 */
export function trajectory(
  props: ILieTogetherDrapeTrajectory,
): IAutoMovieMotionHumanActionPlan {
  const duration: number = props.plan.end;
  const traced: IAutoMovieMotionHumanActionPlan = trajectoryArmGoal({
    context: props.context,
    plan: props.plan,
    side: props.drape.side,
    span: {
      start: 0,
      ready: props.settle,
      relax: duration,
      end: duration,
    },
  });
  return {
    ...traced,
    contacts: [
      ...traced.contacts,
      {
        part: props.drape.part,
        kind: "bear",
        region: props.drape.palm,
        start: props.settle / duration,
        end: 1,
        support: {
          kind: "person",
          subject: props.partner,
          region: props.drape.region,
        },
      },
    ],
  };
}
