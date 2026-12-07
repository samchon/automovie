import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import {
  prepareHumanColliderMinima,
} from "../../../collider-placement/bounds/prepareHumanColliderMinima";
import { prepareAtOrigin } from "./prepareAtOrigin";

/**
 * Prepare how far a posture's lowest bone lies above its root.
 *
 * @param body The canonical motion body.
 * @returns The reader of the lowest point of the body's colliders above the
 *   root, metres (negative below it): the body's surface, as the floor audit
 *   reads it, by the posture, its root anywhere.
 */
export function prepareStuntFallLowest(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => number {
  const frames: ReturnType<typeof prepareAtOrigin> = prepareAtOrigin(body);
  const minimum: ReturnType<typeof prepareHumanColliderMinima> =
    prepareHumanColliderMinima(body);
  return (posture: IAutoMovieMotionHumanPosture): number =>
    minimum(frames(posture))[0]!;
}
