import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

/**
 * Signed lateral offset of the humeral head from the thorax sagittal plane
 * in mm. A rigid transformation of both frames preserves the projection.
 * Keep the sign so a side reversal cannot pass as a positive width edit.
 */
export function measureHumanShoulderReach(
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
): number {
  const thorax: IAutoMovieHumanSegmentFrame | undefined = frames.get("thorax");
  const humerus: IAutoMovieHumanSegmentFrame | undefined = frames.get(
    "humerus",
  );
  if (thorax === undefined || humerus === undefined)
    throw new Error("Shoulder reach needs both thorax and humerus frames.");
  const reach: number = AutoMovieGeometrySolidVector.dot(
    AutoMovieGeometrySolidVector.sub(humerus.origin, thorax.origin),
    thorax.axes[2],
  );
  if (!(Number.isFinite(reach) && reach !== 0))
    throw new RangeError("Shoulder reach must be finite and nonzero.");
  return reach;
}
