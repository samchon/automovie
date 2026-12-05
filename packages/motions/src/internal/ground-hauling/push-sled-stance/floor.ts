import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanEntryState, AutoMovieHumanSide } from "@automovie/interface";
import { prepareHumanFootOffset } from "../../jump/prepareHumanFootOffset";

/**
 * The floor a push stands on: the height of the entry's lower sole, world
 * metres, from which a handle's height is read.
 * Parameter body: The body.
 * Parameter feet: Each foot at the entry.
 * Returns: The floor's height, world metres.
 */
export function floor(
  body: IAutoMovieMotionHumanBody,
  feet: IAutoMovieMotionHumanEntryState["feet"],
): number {
  return Math.min(
    ...(["left", "right"] as const).map(
      (foot: AutoMovieHumanSide): number =>
        feet[foot].ankle.y +
        AutoMovieEngineQuaternion.rotateVector(
          feet[foot].rotation,
          prepareHumanFootOffset(body, foot, "sole")(),
        ).y,
    ),
  );
}
