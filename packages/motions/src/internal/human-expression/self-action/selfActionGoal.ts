import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import type { IHumanSelfActionPlace } from "./IHumanSelfActionPlace";

/**
 * A raising self action's hand on a place by its own shoulder, lowered by
 * `drop` arm lengths, in the place's turn.
 *
 * @param context The occurrence.
 * @param side The raised arm.
 * @param place The place and the hand's attitude there.
 * @param surface The hand surface laid on the place.
 * @param drop How far below the place, arm lengths.
 * @returns The hand's goal, tracking the displayed shoulder.
 */
export function selfActionGoal(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  place: IHumanSelfActionPlace,
  surface: "palm" | "fist",
  drop: number,
): IAutoMovieMotionHumanEffectorGoal {
  const height: number =
    place.share.y === "eye"
      ? (context.body.measure.eyeHeight - context.body.measure.shoulderHeight) /
        AutoMovieMotionHumanFrame.distance(context, "arm", 1)
      : place.share.y;
  return {
    effector: { type: "hand", side, surface },
    target: {
      type: "offset",
      of: { type: "place", name: "shoulder", side },
      transform: {
        position: AutoMovieMotionHumanFrame.armOffset(context, side, {
          x: place.share.x,
          y: height - drop,
          z: place.share.z,
        }, place.outside * context.body.measure.shoulderHalfWidth),
        // The mirror across the midline turns the right hand's turn into the
        // left's.
        rotation:
          side === "right"
            ? place.rotation
            : {
                x: place.rotation.x,
                y: -place.rotation.y,
                z: -place.rotation.z,
                w: place.rotation.w,
              },
      },
    },
    track: "live",
  };
}
