import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStand,
} from "@automovie/interface";

import { STAND_SECONDS } from "../locomotion/STAND_SECONDS";
import { STAND_SETTLE } from "../locomotion/STAND_SETTLE";
import { EVERYDAY_STAND } from "./EVERYDAY_STAND";

/** Settle over the entered feet and stand quietly to the end of the hold. */
export function everydayStand(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStand.IParams>,
  side: AutoMovieHumanSide,
): ReturnType<typeof EVERYDAY_STAND> {
  const {
    hold = STAND_SECONDS,
    sway,
    on,
  }: IAutoMovieMotionHumanStand.IParams = context.params;
  return EVERYDAY_STAND(context, {
    timing: {
      phases: [
        {
          name: "settling",
          length: { type: "split", of: hold, lead: STAND_SETTLE, take: "lead" },
          fixed: true,
          event: false,
        },
        { name: "settled", length: { type: "at", time: hold } },
      ],
    },
    operands: [
      {
        type: "stand",
        props: {
          side,
          ...(sway === undefined ? {} : { sway }),
          ...(on === undefined ? {} : { on: on.prop }),
        },
      },
    ],
  });
}
