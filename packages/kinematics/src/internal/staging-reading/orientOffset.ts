import type { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieFrameOffset,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { orientRotation } from "./orientRotation";

/** Prepare local axes before a symmetry or a shift acts in them. */
export function orientOffset(
  report: Reading.IReadingReport,
  segments: Reading.ReadingPath,
  by: IAutoMovieFrameOffset.ITransform,
): IAutoMovieRigidTransform {
  const { rotation } = by;
  if (!rotation.align && !rotation.turns) return by;
  return {
    position: by.position,
    rotation: orientRotation(report, [...segments, "by", "rotation"], rotation),
  };
}
