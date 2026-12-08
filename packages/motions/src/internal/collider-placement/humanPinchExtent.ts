import type {
  IAutoMoviePhysicalShapeBox,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The box's half extent along a direction of its own frame. */
export function humanPinchExtent(
  box: IAutoMoviePhysicalShapeBox,
  direction: IAutoMovieVector3,
): number {
  return (
    Math.abs(box.halfExtents.x * direction.x) +
    Math.abs(box.halfExtents.y * direction.y) +
    Math.abs(box.halfExtents.z * direction.z)
  );
}
