import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import type { IStroke as IHumanGestureStrokeStroke } from "../human-gesture/human-gesture-stroke/IStroke";
import { prepareStroke as humanGestureStrokePrepareStroke } from "../human-gesture/human-gesture-stroke/prepareStroke";

/**
 * Measure a gesture's transport and stroke before binding its motion clock,
 * then bind it over the parts beneath it, if any.
 */
export function gesturePrepareStroke(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGesture.IParams,
): IAutoMovieMotionHumanGesture.IPreparedStroke {
  const stroke: IHumanGestureStrokeStroke = humanGestureStrokePrepareStroke({
    ...context,
    params: props,
  });
  return {
    phases: stroke.natural,
    bind(
      phases: IAutoMovieMotionHumanPhases<IAutoMovieMotionHumanGesture.Instant>,
      beneath?: readonly IAutoMovieMotionHumanPreparedPart[],
    ): IAutoMovieMotionHumanGesture.IBoundStroke {
      const plan: ReturnType<typeof stroke.bind> = stroke.bind(phases, beneath);
      if ("part" in plan) return plan;
      return {
        part: prepareHumanPlan(
          plan,
          plan.channels === undefined
            ? undefined
            : {
                name: "gesture",
                channels: plan.channels,
                start: 0,
                end: plan.end,
              },
        ),
        ...(plan.balanceWindow === undefined
          ? {}
          : { balanceWindow: plan.balanceWindow }),
      };
    },
  };
}
