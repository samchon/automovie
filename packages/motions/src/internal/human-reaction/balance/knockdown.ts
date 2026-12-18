import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanKnockdown,
} from "@automovie/interface";

import { KNOCKDOWN } from "./knockdown/KNOCKDOWN";
import { ROLLED } from "./knockdown/ROLLED";
import { SEATED } from "./knockdown/SEATED";

/** Go down through the seat onto the back and lie there for the hold. */
export function knockdown(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKnockdown.IParams>,
): ReturnType<typeof KNOCKDOWN> {
  const { hold = 1, manner }: IAutoMovieMotionHumanKnockdown.IParams =
    context.params;
  return KNOCKDOWN(context, {
    timing: {
      manner,
      phases: [
        {
          name: "falling",
          length: { type: "range", range: SEATED },
          fixed: true,
          event: false,
        },
        {
          name: "seated",
          length: { type: "range", range: ROLLED },
          fixed: true,
        },
        { name: "down", length: hold, still: true },
      ],
      names: { seated: "stroke", down: "relax" },
    },
    operands: [
      {
        type: "lieDown",
        props: {
          start: "start",
          route: [
            { posture: "sit", time: "seated" },
            { posture: "supine", time: "down" },
          ],
        },
      },
    ],
  });
}
