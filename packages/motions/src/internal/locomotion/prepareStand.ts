import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanStand,
} from "@automovie/interface";

import type { IPrepareStandReading } from "./IPrepareStandReading";
import { prepareStandReading } from "./prepareStandReading";

/**
 * Prepare the standing posture read by whole-action posture composers.
 * @param context The fixed action context; the action binds its duration later.
 * @param side The acting side that signs lateral sway; the right when absent.
 * @returns A stand planner at a positive duration in seconds.
 */
export function prepareStand(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStand.IParams>,
  side: AutoMovieHumanSide = "right",
): (duration: number) => IAutoMovieMotionHumanActionPlan {
  const read: (duration: number) => IPrepareStandReading = prepareStandReading(
    context,
    side,
  );
  return (duration: number): IAutoMovieMotionHumanActionPlan => {
    const { posture, preparePosture, stand, settle } = read(duration);
    const { on } = stand;
    function plant(
      part: "leftFoot" | "rightFoot",
      support: IAutoMovieMotionHumanContactWindow.ISupport,
    ): IAutoMovieMotionHumanContactWindow {
      return {
        part,
        kind: "plant",
        start: 0,
        end: 1,
        support:
          on === undefined
            ? { ...support }
            : { kind: "prop", subject: on.prop },
      };
    }
    return {
      end: duration,
      events: [{ name: "settled", time: settle }],
      // Once settled, without sway or a moving support, every term is constant.
      ...(stand.sway === 0 && on === undefined && settle < duration
        ? { still: { start: settle, end: duration } }
        : {}),
      contacts: [
        plant("leftFoot", stand.supports.left),
        plant("rightFoot", stand.supports.right),
      ],
      posture,
      preparePosture,
    };
  };
}
