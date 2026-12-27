import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigJointBall,
  IAutoMovieRigRange,
} from "@automovie/interface";

import type { ILeadPlane } from "./ILeadPlane";

/** One bound of a twist at a swing, as the plane that holds around it. It is the one that a solve reads there. */
export function twistPlane(
  samples: readonly IAutoMovieRigJointBall.ITwist[],
  of: keyof IAutoMovieRigRange,
  x: number,
  y: number,
): ILeadPlane {
  const { range, byX, byY } = AutoMovieGeometryRigRoomOperations.twistRoom(
    samples,
    x,
    y,
  );
  return {
    base: range[of] - byX[of] * x - byY[of] * y,
    slopes: [byX[of], byY[of]],
  };
}
