import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
} from "@automovie/interface";

import type { AutoMovieMotionHumanCarrying } from "../../templates/interaction/carrying/AutoMovieMotionHumanCarrying";
import { INTERRUPTS } from "./INTERRUPTS";
import { RIGID_CARRY } from "./RIGID_CARRY";
import { WORLD } from "./WORLD";

/** Move a prop in both hands over the seconds given, and release it there or keep it. */
export function prepareHumanTabletopMove(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCarrying.ITabletop>,
  destination: IAutoMovieMotionFrameTarget,
  release: boolean,
): ReturnType<typeof RIGID_CARRY> {
  const { prop, leftSite, rightSite, seconds }: AutoMovieMotionHumanCarrying.ITabletop =
    context.params;
  const until: Pick<IAutoMovieMotionHumanCustody.IHolder<"arrive">, "end"> = release
    ? { end: "arrive" }
    : {};
  return RIGID_CARRY(context, {
    timing: {
      phases: [
        { name: "travel", length: seconds, fixed: true, event: false },
        { name: "arrive", length: 0 },
      ],
    },
    groups: [[
      {
        type: "custodyShare",
        props: {
          prop,
          frame: WORLD,
          holders: [
            { side: "left", site: leftSite, ...until },
            { side: "right", site: rightSite, ...until },
          ],
          path: [{ time: "arrive", pose: destination }],
        },
      },
    ]],
    ...(release ? {} : { interrupts: INTERRUPTS }),
  });
}
