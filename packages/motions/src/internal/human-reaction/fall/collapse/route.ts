import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCollapse,
} from "@automovie/interface";

import type { CollapseInstant } from "./CollapseInstant";

/**
 * The floor postures a staged fall goes through: onto the seat and the back
 * backward, onto the knees and face down forward, onto the knees and the
 * falling side sideways.
 */
export function route(
  direction: Exclude<IAutoMovieMotionHumanCollapse.Direction, "inPlace">,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanBase.IFloorStage<CollapseInstant>[] {
  if (direction === "backward")
    return [
      { posture: "sit", time: "knees" },
      { posture: "supine", time: "down" },
    ];
  return [
    { posture: "kneel", time: "knees" },
    {
      posture:
        direction === "forward"
          ? "prone"
          : side === "left"
            ? "lateralLeft"
            : "lateralRight",
      time: "down",
    },
  ];
}
