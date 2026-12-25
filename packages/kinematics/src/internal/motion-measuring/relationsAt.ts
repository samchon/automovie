import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { holdsAt } from "../staged-motion/holdsAt";

/** The relations that hold at a second as seen from one side, each with the share of its first frame. */
export function relationsAt(
  motion: IAutoMovieStagedMotion,
  second: number,
  side: AutoMovieCompilerSide,
): readonly AutoMovieKinematicsFrameReading.IRelation[] {
  return motion.relations
    .filter(({ interval }) => holdsAt(interval, second, side))
    .map(({ a, b, lead }) => {
      const share: Float64Array = Float64Array.of(1);
      if (lead >= 0)
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(motion.curves[lead]!, second, side, share);
      return { a, b, lead: share[0]! };
    });
}
