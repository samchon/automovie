import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTravelLeaf,
} from "@automovie/interface";

import { DOOR_HOLD } from "./DOOR_HOLD";

/** Take a door's handle and keep it while the leaf swings. */
export function prepareHumanDoorOpening(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTravelLeaf.IParams>,
): ReturnType<typeof DOOR_HOLD> {
  const { door, handle, duration, hand: side = "right" }: IAutoMovieMotionHumanTravelLeaf.IParams =
    context.params;
  const target: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: door,
    site: handle,
  };
  return DOOR_HOLD(context, {
    timing: {
      phases: [
        {
          name: "reach",
          length: {
            type: "aimed",
            reach: { type: "effector", limb: `${side}Arm`, side, target },
            target: { type: "grip", target, side },
          },
          event: false,
        },
        { name: "held", length: { type: "at", time: duration } },
      ],
    },
    operands: [
      {
        type: "gripOn",
        props: {
          target,
          side,
          start: "start",
          time: "held",
          take: false,
          recourse: ["lean", "step"],
          digits: { open: "closure" },
        },
      },
    ],
  });
}
