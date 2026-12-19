import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { actWithHand } from "../guard-pose/actWithHand";
import { EVERYDAY_SWIPE_TOUCHSCREEN } from "./EVERYDAY_SWIPE_TOUCHSCREEN";

/** Reach a fixed screen, swipe across it and withdraw. */
export function everydaySwipeTouchscreen(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanEveryday.ISwipeTouchscreen>,
): ReturnType<typeof EVERYDAY_SWIPE_TOUCHSCREEN> {
  const {
    prop,
    screen,
    from,
    to,
    hand,
    duration = 0.2851,
    approach,
    withdraw,
  }: AutoMovieMotionHumanEveryday.ISwipeTouchscreen = context.params;
  return EVERYDAY_SWIPE_TOUCHSCREEN(context, {
    timing: {
      phases: [
        { name: "approach", length: approach, fixed: true, event: false },
        { name: "touchIn", length: duration, fixed: true },
        { name: "touchOut", length: withdraw, fixed: true },
        { name: "withdrawn", length: 0 },
      ],
    },
    groups: [
      [
        actWithHand<"approach" | "touchIn" | "touchOut" | "withdrawn">(
          hand ?? { type: "dominant", limb: "hand" },
          (side) => ({
            type: "traceSwipe",
            props: {
              at: ["touchIn", "touchOut"],
              travel: ["approach", "withdrawn"],
              side,
              screen: { type: "site", entity: prop, site: screen },
              from,
              to,
            },
          }),
        ),
      ],
    ],
  });
}
