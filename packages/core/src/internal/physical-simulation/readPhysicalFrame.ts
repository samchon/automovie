import type {
  IAutoMoviePhysicalSegmentState,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

/**
 * One segment's state.
 */
export function readPhysicalFrame(
  body: AutoMovieCoreXpbdBody,
): IAutoMoviePhysicalSegmentState {
  const position: IAutoMovieVector3 = { ...body.translation() };
  return {
    position,
    rotation: { ...body.rotation() },
    velocity: { ...body.velocityAtPoint(position) },
    angularVelocity: { ...body.angvel() },
  };
}
