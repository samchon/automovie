import {
  IAutoMovieSubjectReviewViewpoint,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Throw unless every viewpoint has a unique id, a positive distance and a unit
 * direction.
 */
export function validateViewpointPlan(
  viewpoints: readonly IAutoMovieSubjectReviewViewpoint[],
): void {
  const ids: Set<string> = new Set<string>();
  for (const viewpoint of viewpoints) {
    if (ids.has(viewpoint.id))
      throw new RangeError(
        `Subject review viewpoint id "${viewpoint.id}" is duplicated.`,
      );
    ids.add(viewpoint.id);
    if (viewpoint.distance <= 0)
      throw new RangeError(
        `Subject review viewpoint "${viewpoint.id}" distance must be positive.`,
      );
    const direction: IAutoMovieVector3 = viewpoint.direction;
    const length: number = Math.hypot(direction.x, direction.y, direction.z);
    if (Math.abs(length - 1) > 1e-6)
      throw new RangeError(
        `Subject review viewpoint "${viewpoint.id}" direction must be a unit vector.`,
      );
  }
}
