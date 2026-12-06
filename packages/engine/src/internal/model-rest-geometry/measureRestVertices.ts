import type {
  IAutoMovieComputeModelRestExtent,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Read a model-space box from placed vertices, or null when none are read. */
export function measureRestVertices(
  read: (visit: (point: IAutoMovieVector3) => void) => void,
): IAutoMovieComputeModelRestExtent.IResult {
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  read((point: IAutoMovieVector3): void => {
    if (point.x < min.x) min.x = point.x;
    if (point.y < min.y) min.y = point.y;
    if (point.z < min.z) min.z = point.z;
    if (point.x > max.x) max.x = point.x;
    if (point.y > max.y) max.y = point.y;
    if (point.z > max.z) max.z = point.z;
  });
  return min.y === Infinity ? null : { min, max };
}
