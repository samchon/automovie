import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { IJointPart } from "./IJointPart";
import type { IJointStretch } from "./IJointStretch";
import { cutJoints } from "./cutJoints";

/** Read the cubics of some coordinates of one body between all their knots within a time, as `cutJoints` cuts it. */
export function jointStretches(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  coordinates: readonly number[],
  interval: IAutoMovieMotionInterval,
): readonly IJointStretch[] {
  return cutJoints(pieces, body, coordinates, interval).map(
    ({ read }: IJointPart): IJointStretch => read(),
  );
}
