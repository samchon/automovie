import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";

import { HUMAN_CHANNEL_ORDER } from "../action-channels/HUMAN_CHANNEL_ORDER";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import type { IMotionPlacementProjection } from "../motion-compiler/composition/IMotionPlacementProjection";
import { SIDES } from "./project-face-task/SIDES";

/**
 * Project a placed hand-to-face task onto the channels its own movements write.
 *
 * Over a carrier the task overlays only those channels, in canonical order.
 * Each hand whose arm the task moves is driven with or without a contact
 * window, so an implied tool, a held sheet or a watch keeps its arm over the
 * carrier. The task's named contact, kept by a settled placement, is its
 * arrival.
 *
 * @param context The occurrence the task is placed in.
 * @param action The admitted task plan, with the channels it writes.
 * @param motion The placed task.
 * @returns The task's overlay, driven hands and arrival.
 */
export function projectFaceTask(
  context: IAutoMovieMotionHumanActionContext,
  action: IAutoMovieMotionHumanActionPlan,
  motion: IHumanPlan,
): IMotionPlacementProjection {
  const written: IAutoMovieMotionHumanActionPlan["channels"] = action.channels;
  const hands: AutoMovieHumanSide[] = SIDES.filter(
    (side: AutoMovieHumanSide): boolean =>
      motion.hands?.includes(side) === true || written?.includes(`${side}Arm`) === true,
  );
  return {
    ...(context.carrier === undefined
      ? {}
      : {
          over: {
            name: "faceTask",
            channels: written === undefined
              ? HUMAN_CHANNEL_ORDER
              : HUMAN_CHANNEL_ORDER.filter((
                channel: AutoMovieMotionHumanChannel,
              ): boolean => written.includes(channel)),
            start: 0,
            end: motion.end,
          },
        }),
    ...(hands.length === 0 ? {} : { hands }),
    ...(motion.decisive === undefined ? {} : { decisive: motion.decisive }),
  };
}
