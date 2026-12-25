import type { IPlaceShape } from "./IPlaceShape";
import type { IPlanePoint } from "./IPlanePoint";

/** Metres by which a place lies beyond a limit, negative where it is allowed. */
export function excessOver(
  { type, x, z, size }: IPlaceShape,
  place: IPlanePoint,
): number {
  if (type === "edge") return x * place.x + z * place.z - size;
  const distance: number = Math.sqrt((place.x - x) ** 2 + (place.z - z) ** 2);
  return type === "inside" ? distance - size : size - distance;
}
