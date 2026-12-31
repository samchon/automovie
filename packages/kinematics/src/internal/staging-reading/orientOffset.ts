import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieFrameOffset,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { ReadOperand } from "./ReadOperand";
import { orientRotation } from "./orientRotation";

/** Prepare local axes before a symmetry or a shift acts in them. */
export function orientOffset(
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  by: IAutoMovieFrameOffset.ITransform,
  read: ReadOperand,
): IAutoMovieRigidTransform {
  const { rotation } = by;
  if (!rotation.align && !rotation.turns) return by;
  return {
    position: by.position,
    rotation: orientRotation(
      report,
      [...segments, "by", "rotation"],
      rotation,
      read,
    ),
  };
}
