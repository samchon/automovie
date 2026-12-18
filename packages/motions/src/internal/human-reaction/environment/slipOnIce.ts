import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanReaction } from "../../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import { SLIP_ON_ICE } from "./slip-on-ice/SLIP_ON_ICE";

/** Lose one heel forward while the trunk leans back, then come upright. */
export function slipOnIce(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanReaction.IIceSlip>,
): ReturnType<typeof SLIP_ON_ICE> {
  const {
    side,
    travel,
    slip,
    recover,
    lean,
  }: AutoMovieMotionHumanReaction.IIceSlip = context.params;
  return SLIP_ON_ICE(context, {
    timing: {
      phases: [
        { name: "slipped", length: slip, fixed: true },
        { name: "caught", length: recover, fixed: true },
      ],
      names: { end: "recovered" },
    },
    operands: [
      {
        type: "trunkLean",
        props: {
          start: "slipped",
          end: "recovered",
          rise: { start: "slipped", end: "caught" },
          fall: { start: "caught", end: "recovered" },
          toward: { type: "heading", azimuth: 180 },
          angle: lean,
          share: "spine",
        },
      },
      {
        type: "footSlide",
        props: {
          side,
          start: "slipped",
          end: "caught",
          along: { x: 0, y: 0, z: travel },
          part: "heel",
        },
      },
    ],
  });
}
