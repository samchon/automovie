import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { HumanGestureStroke } from "../compose/internal/HumanGestureStroke";
import { prepareHumanPlan } from "../internal/action-preparation/prepareHumanPlan";

/** Commands for timing and fitting communicative strokes. */
export namespace AutoMovieMotionHumanGesture {
  /**
   * Measure a gesture's transport and stroke before binding its motion clock.
   *
   * The first stage admits the gesture's inputs and prepares the hand paths
   * it measures. Binding fits the selected stroke once over that clock. When
   * the body rides a carrier the result writes only the claimed channels.
   *
   * @param context The entered body, supports, target readers and variation.
   * @param props The kind of gesture, its effort, repetitions and optional hold.
   * @returns The natural clock and the command that binds it or a chosen clock.
   */
  export function prepareStroke(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGesture.IParams,
  ): IAutoMovieMotionHumanGesture.IPreparedStroke {
    const stroke: HumanGestureStroke.IStroke = HumanGestureStroke.prepareStroke(
      {
        ...context,
        params: props,
      },
    );
    return {
      phases: stroke.natural,
      bind(
        phases: IAutoMovieMotionHumanPhases<IAutoMovieMotionHumanGesture.Instant>,
      ): IAutoMovieMotionHumanGesture.IBoundStroke {
        const plan: ReturnType<typeof stroke.bind> = stroke.bind(phases);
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
}
