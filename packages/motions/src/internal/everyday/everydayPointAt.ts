import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { EVERYDAY_POINT_AT } from "./EVERYDAY_POINT_AT";

/** Point at a target and return the arm to entry. */
export function everydayPointAt(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanEveryday.IPointAt>,
): ReturnType<typeof EVERYDAY_POINT_AT> {
  const {
    side,
    target,
    approach,
    recovery,
  }: AutoMovieMotionHumanEveryday.IPointAt = context.params;
  return EVERYDAY_POINT_AT(context, {
    timing: {
      phases: [
        { name: "approach", length: approach, fixed: true, event: false },
        { name: "point", length: recovery, fixed: true, event: false },
      ],
    },
    operands: [
      {
        type: "reachPoint",
        props: { side, target, times: { point: "point", relax: "end" } },
      },
    ],
  });
}
