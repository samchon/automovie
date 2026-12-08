import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareAtOrigin } from "./prepareAtOrigin";

/**
 * Prepare the displayed hips' offset from the root.
 *
 * It places a whole-body posture so its displayed hips fall on a wanted world
 * point: the hips' offset from the root is read once by resolving the posture
 * at the origin, and the root is the wanted point less that offset. Falls use
 * it to carry a lying or tumbling body along a computed hips path.
 *
 * @param body The canonical motion body.
 * @returns The reader of hips minus root, world metres, by the posture, its
 *   root anywhere.
 */
export function prepareStuntFallOffset(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const frames: ReturnType<typeof prepareAtOrigin> = prepareAtOrigin(body);
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    frames(posture)[AutoMovieEngineBoneIndex.hips]!.worldPosition;
}
