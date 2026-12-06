import type { IAutoMoviePhysicalShape, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import { preparePhysicalShapeBounds } from "../physical-bounds/preparePhysicalShapeBounds";
import { readPhysicalColliderCorners } from "./readPhysicalColliderCorners";
import { preparePhysicalSupportPoint } from "../physical-shape-reads/preparePhysicalSupportPoint";

/**
 * Prepare a collider's outline: its vertices at a pose, or a rounded shape's
 * bounds' corners, each at the height the outline is taken at.
 */
export function prepareShapePoints(
  shape: IAutoMoviePhysicalShape,
): (pose: IAutoMovieRigidTransform) => IAutoMovieVector3[] {
  const corners: readonly IAutoMovieVector3[] | undefined =
    readPhysicalColliderCorners(shape);
  if (corners) {
    const points = corners.map(
      preparePhysicalSupportPoint,
    );
    return (pose: IAutoMovieRigidTransform): IAutoMovieVector3[] =>
      points.map((read) => read(pose));
  }
  const bounds: ReturnType<
    typeof preparePhysicalShapeBounds
  > = preparePhysicalShapeBounds(shape);
  return (pose: IAutoMovieRigidTransform): IAutoMovieVector3[] => {
    const { min, max } = bounds(pose);
    return [
      { x: min.x, y: min.y, z: min.z },
      { x: min.x, y: min.y, z: max.z },
      { x: max.x, y: min.y, z: min.z },
      { x: max.x, y: min.y, z: max.z },
    ];
  };
}
