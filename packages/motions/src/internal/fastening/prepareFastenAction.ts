import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFasten,
  IAutoMovieMotionHumanPhasesFrameTravel,
} from "@automovie/interface";

import { FASTEN } from "./FASTEN";

/** Pinch the fastener, draw it to its stop and bring the hands back. */
export function prepareFastenAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFasten>,
): ReturnType<typeof FASTEN> {
  const {
    fastener,
    direction,
    steady,
    duration,
    hand: side = "right",
  }: IAutoMovieMotionHumanFasten = context.params;
  const reach: IAutoMovieMotionHumanPhasesFrameTravel = {
    type: "frames",
    from: { type: "link", link: `${side}Hand` },
    to: fastener.type === "zip" ? fastener.pull[0] : fastener.button,
  };
  return FASTEN(context, {
    timing: {
      phases: [
        {
          name: "approach",
          length: { type: "aimed", reach, target: 0 },
          event: false,
        },
        { name: "stroke", length: duration },
        { name: "relax", length: { type: "transport", reach } },
      ],
    },
    operands: [
      {
        type: "handFasten",
        props: {
          side,
          fastener,
          ...(direction === undefined ? {} : { direction }),
          ...(steady === undefined ? {} : { steady }),
          start: "start",
          time: "stroke",
          holdEnd: "relax",
          end: "end",
        },
      },
    ],
  });
}
