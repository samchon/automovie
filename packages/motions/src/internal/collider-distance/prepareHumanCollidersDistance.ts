import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCollidersDistanceToSegment } from "./prepareHumanCollidersDistanceToSegment";

/**
 * The signed distance from a point to a posed body.
 * Parameter body: The body.
 * Returns: The stage of its posed bones, world frame, giving the reader of the
 * distance to the nearest collider and its bone from the point, world metres.
 * When the reduction remains positive Infinity, including an
 * empty observed profile.
 */
export function prepareHumanCollidersDistance(
  body: IAutoMovieMotionHumanBody,
): (
  bones: IAutoMovieResolvedBones,
) => (point: IAutoMovieVector3) => IAutoMovieMotionHumanColliders.IDistance {
  const segment: ReturnType<typeof prepareHumanCollidersDistanceToSegment> =
    prepareHumanCollidersDistanceToSegment(body);
  return (bones: IAutoMovieResolvedBones) => {
    const distance: ReturnType<typeof segment> = segment(bones);
    return (
      point: IAutoMovieVector3,
    ): IAutoMovieMotionHumanColliders.IDistance =>
      distance(point, point);
  };
}
