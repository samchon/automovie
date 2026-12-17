import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartTravel,
} from "@automovie/interface";

import type { AutoMovieMotionHumanCarrier } from "../../templates/carrier/AutoMovieMotionHumanCarrier";
import { CARRIER_WALK } from "./CARRIER_WALK";
import { releasedCuts } from "./releasedCuts";
import { retentiveCuts } from "./retentiveCuts";

/** Walk to a floor mark while the hands move a carrier to its arrival pose. */
export function pushCarrier(
  context: IAutoMovieMotionHumanActionContext<
    Omit<AutoMovieMotionHumanCarrier.IParams, "to">
  >,
  target: IAutoMovieMotionFrameTarget,
): ReturnType<typeof CARRIER_WALK> {
  const {
    carrier,
    handles,
    direction,
    resistance,
    arrival,
    settle = 0,
    retain,
  }: Omit<AutoMovieMotionHumanCarrier.IParams, "to"> = context.params;
  const walk: IAutoMovieMotionHumanPartTravel = {
    type: "travel",
    props: {
      target,
      armSwing: 0,
      ...(direction === "pull"
        ? {
            facing: { type: "yaw", yaw: context.entry.posture.yaw },
            arrivalFacing: { type: "yaw", yaw: context.entry.posture.yaw },
          }
        : { arrivalFacing: "path" }),
      start: "start",
      end: "stop",
    },
  };
  return CARRIER_WALK(context, {
    timing: {
      phases: [
        {
          name: "roll",
          length: { type: "operation", operation: walk },
          fixed: true,
        },
        { name: "stop", length: settle, fixed: true },
      ],
      names: retain === true ? undefined : { end: "release" },
    },
    operands: [walk],
    groups: [
      [
        {
          type: "custodyPush",
          props: {
            carrier,
            handles,
            direction,
            resistance,
            path: [
              { time: "roll", pose: { type: "root", entity: carrier } },
              { time: "stop", pose: arrival },
            ],
            start: "roll",
            end: "stop",
            release: retain === true ? undefined : "release",
          },
        },
      ],
    ],
    decisive: "stop",
    family: "pushCarrier",
    interrupts: retain === true ? retentiveCuts : releasedCuts,
  });
}
