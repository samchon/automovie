import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

export function headSegments(
  colliders: IAutoMovieMotionHumanColliders.INeutral,
): readonly IAutoMovieMotionHumanColliders.ISegment[] {
  return colliders.segments.filter((part): boolean => part.bone === "head");
}
