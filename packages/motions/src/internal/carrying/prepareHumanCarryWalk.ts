import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartStepLocomote,
} from "@automovie/interface";

import type { AutoMovieMotionHumanCarrying } from "../../templates/interaction/carrying/AutoMovieMotionHumanCarrying";
import type { CarryPhase } from "./CarryPhase";
import { INTERRUPTS } from "./INTERRUPTS";
import { WALKED_CARRY } from "./WALKED_CARRY";
import { WORLD } from "./WORLD";

/** Walk to a point while both hands bring a prop to its arrival pose. */
export function prepareHumanCarryWalk(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCarrying.IRigidRow>,
  type: AutoMovieMotionHumanCarrying.IParams["type"],
): ReturnType<typeof WALKED_CARRY> {
  const { prop, leftSite, rightSite, to, arrival, speed }: AutoMovieMotionHumanCarrying.IRigidRow =
    context.params;
  const walk: IAutoMovieMotionHumanPartStepLocomote<CarryPhase> = {
    type: "stepLocomote",
    props: {
      mode: "walk",
      path: [to],
      ...(speed === undefined ? {} : { speed }),
      start: "travel",
      end: "arrive",
    },
  };
  return WALKED_CARRY(context, {
    timing: {
      phases: [
        {
          name: "travel",
          length: { type: "operation", operation: walk },
          event: false,
        },
        { name: "arrive", length: 0 },
      ],
    },
    groups: [[
      walk,
      {
        type: "custodyShare",
        props: {
          prop,
          frame: WORLD,
          holders: [
            { side: "left", site: leftSite },
            { side: "right", site: rightSite },
          ],
          path: [{ time: "arrive", pose: arrival }],
          orientation: type === "tray" ? "upright" : "hand",
          recourse: [],
        },
      },
    ]],
    interrupts: INTERRUPTS,
  });
}
