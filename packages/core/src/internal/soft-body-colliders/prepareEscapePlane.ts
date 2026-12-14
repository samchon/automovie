import type {
  IAutoMovieSoftColliderPlane,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { SoftBodyEscape } from "./SoftBodyEscape";

/**
 * Prepare the move of a penetrating point along the admitted plane normal;
 * normal scale remains the domain validator's responsibility.
 */
export function prepareEscapePlane(
  collider: IAutoMovieSoftColliderPlane,
): SoftBodyEscape {
  const normal: IAutoMovieVector3 = collider.normal;
  const length: number = Math.sqrt(
    normal.x * normal.x + normal.y * normal.y + normal.z * normal.z,
  );
  const nx: number = normal.x / length;
  const ny: number = normal.y / length;
  const nz: number = normal.z / length;
  const { offset }: IAutoMovieSoftColliderPlane = collider;
  return (predicted: Float64Array<ArrayBufferLike>, base: number): void => {
    const signed: number =
      nx * predicted[base] +
      ny * predicted[base + 1] +
      nz * predicted[base + 2];
    if (signed >= offset) return;
    const push: number = offset - signed;
    predicted[base] += nx * push;
    predicted[base + 1] += ny * push;
    predicted[base + 2] += nz * push;
  };
}
