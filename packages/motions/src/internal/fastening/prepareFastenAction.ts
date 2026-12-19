import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFasten,
  IAutoMovieMotionHumanPhasesFrameTravel,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { actBySide } from "../guard-pose/actBySide";
import { FASTEN } from "./FASTEN";

/** Pinch the fastener with the named hand or the dominant one, draw it to its stop and bring the hands back. */
export function prepareFastenAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFasten>,
): ReturnType<typeof FASTEN> {
  const {
    fastener,
    direction,
    steady,
    duration,
    hand,
  }: IAutoMovieMotionHumanFasten = context.params;
  const by: IAutoMovieMotionHumanSideRule = { type: "dominant", limb: "hand" };
  function reach(side: AutoMovieHumanSide): IAutoMovieMotionHumanPhasesFrameTravel {
    return {
      type: "frames",
      from: { type: "link", link: `${hand ?? side}Hand` },
      to: fastener.type === "zip" ? fastener.pull[0] : fastener.button,
    };
  }
  return FASTEN(context, {
    timing: {
      phases: [
        {
          name: "approach",
          length: {
            type: "sided",
            by,
            left: { type: "aimed", reach: reach("left"), target: 0 },
            right: { type: "aimed", reach: reach("right"), target: 0 },
          },
          event: false,
        },
        { name: "stroke", length: duration },
        {
          name: "relax",
          length: {
            type: "sided",
            by,
            left: { type: "transport", reach: reach("left") },
            right: { type: "transport", reach: reach("right") },
          },
        },
      ],
    },
    operands: [
      actBySide(by, (side) => ({
        type: "handFasten",
        props: {
          side: hand ?? side,
          fastener,
          ...(direction === undefined ? {} : { direction }),
          ...(steady === undefined ? {} : { steady }),
          start: "start",
          time: "stroke",
          holdEnd: "relax",
          end: "end",
        },
      })),
    ],
  });
}
