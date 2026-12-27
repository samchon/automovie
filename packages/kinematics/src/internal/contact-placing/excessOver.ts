import type { IPlaceShape } from "./IPlaceShape";
import type { IPlanePoint } from "./IPlanePoint";

/** Metres by which a place lies beyond a limit, negative where it is allowed. */
export function excessOver(
  { type, x, z, size }: IPlaceShape,
  place: IPlanePoint,
): number {
  if (type === "edge") return x * place.x + z * place.z - size;
  const [dx, dz] = [place.x - x, place.z - z];
  const distance: number = Math.sqrt(dx * dx + dz * dz);
  return type === "inside" ? distance - size : size - distance;
}
